import logging
import os
import json
import csv
import io
import base64

try:
    import fitz
except Exception:
    fitz = None

try:
    import docx
except Exception:
    docx = None

try:
    from odf import text, teletype
    from odf.opendocument import load
except Exception:
    text, teletype, load = None, None, None

from groq import Groq
from asgiref.sync import sync_to_async
from rest_framework import viewsets, status
from rest_framework.views import APIView
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, AllowAny
from django.shortcuts import get_object_or_404
from django.http import StreamingHttpResponse
from django.db.models import Prefetch
from .models import ChatRoom, Message, AIChatMessage
from .serializers import ChatRoomSerializer, MessageSerializer
from .utils.vector_store import store_embedding

logger = logging.getLogger(__name__)


class ChatRoomViewSet(viewsets.ModelViewSet):
    serializer_class = ChatRoomSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        last_msg_qs = Message.objects.select_related("sender").order_by("-created_at")
        base = ChatRoom.objects.select_related("customer").prefetch_related(
            Prefetch("messages", queryset=last_msg_qs, to_attr="prefetched_messages")
        )
        if user.is_admin:
            return base.order_by('-updated_at')
        return base.filter(customer=user, is_active=True)

    @action(detail=False, methods=['post'])
    def get_or_create(self, request):
        """Customer requests to start/open a chat room."""
        user = request.user
        if user.is_admin:
            return Response(
                {'error': 'Admins cannot create customer rooms'},
                status=status.HTTP_400_BAD_REQUEST
            )
        room, created = ChatRoom.objects.get_or_create(
            customer=user, defaults={'is_active': True}
        )
        serializer = self.get_serializer(room)
        return Response(
            serializer.data,
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK
        )


class MessageViewSet(viewsets.ReadOnlyModelViewSet):
    """Fetch message history before connecting to WebSockets."""
    serializer_class = MessageSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        room_id = self.kwargs.get('room_pk')
        user = self.request.user
        room = get_object_or_404(ChatRoom, chat_room_id=room_id)
        if user.is_customer and room.customer != user:
            return Message.objects.none()
        return Message.objects.filter(room_id=room_id).select_related('sender').order_by('created_at')


class AIChatbotViewSet(viewsets.ViewSet):
    """
    Floating AI Chatbot — supports both authenticated customers and guest users.
    Uses the LangGraph-based AIChatbotService from chatbot_agent.py.
    """

    # Singleton service instance shared across requests
    _service = None

    def get_permissions(self):
        """send_message and stream_message are public; everything else requires auth."""
        if self.action in ['send_message', 'stream_message']:
            return [AllowAny()]
        return [IsAuthenticated()]

    @classmethod
    def _get_service(cls):
        """Lazily initialised singleton so the graph is only built once."""
        if cls._service is None:
            from apps.customer_support.services.chatbot_agent import AIChatbotService
            cls._service = AIChatbotService()
        return cls._service

    @action(detail=False, methods=['post'])
    def send_message(self, request):
        """
        POST /api/support/chatbot/send_message/

        Body (JSON):
        {
            "message": "...",
            "history": [{"role": "user"|"ai", "content": "..."}],
            "session_id": "...",           # optional guest session id
            "recently_visited": [          # optional, from frontend
                {"product_id": "...", "name": "...", "price": 999.0, "category": "..."}
            ]
        }
        """
        message_content = (request.data.get('message') or '').strip()
        if not message_content:
            return Response(
                {'error': 'Message content is required.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        chat_history = request.data.get('history', [])
        session_id = request.data.get('session_id') or ''
        recently_visited = request.data.get('recently_visited', [])
        config = request.data.get('config', {})

        # Resolve user — None for anonymous/guest
        user = request.user if request.user.is_authenticated else None

        try:
            service = self._get_service()
            result = service.generate_response(
                user=user,
                current_message=message_content,
                chat_history=chat_history,
                session_id=session_id,
                recently_visited=recently_visited,
                config=config,
            )
            return Response(result, status=status.HTTP_200_OK)

        except Exception as e:
            logger.exception(f"Chatbot send_message error: {e}")
            return Response(
                {'error': 'AI service is temporarily unavailable. Please try again later.'},
                status=status.HTTP_503_SERVICE_UNAVAILABLE
            )

    """
        views.py (relevant excerpt) — SSE streaming endpoint for the ShopSphere AI chatbot.
        
        The ViewSet action stream_message wraps the synchronous stream_response generator
        from AIChatbotService in an async generator so Django/Daphne (ASGI) can stream
        it without blocking the event loop.
        
        SSE vs WebSocket vs plain HTTP
        -------------------------------
        Plain HTTP   — single request → single response; connection closes.
        SSE          — single request → server keeps sending chunks until done (one-way).
        WebSocket    — persistent bidirectional channel; heavier to set up.
        
        SSE is ideal here: the client sends one message and the server streams back
        thoughts + the final reply token-by-token.
        
        Frontend usage example
        -----------------------
            const es = new EventSource('/api/support/chatbot/stream_message/');
            es.onmessage = (event) => {
                const data = JSON.parse(event.data);
                if (data.type === 'thought') showThought(data.content);
                if (data.type === 'token')   appendToken(data.content);
                if (data.done)               es.close();
            };
    """
    @action(detail=False, methods=['post'])
    def stream_message(self, request):
        """
        POST /api/support/chatbot/stream_message/
    
        Streams the chatbot response as Server-Sent Events (SSE). Each chunk is a
        newline-terminated JSON string. Chunk types:
        - {"type": "thought",  "content": "...", "node": "..."}
        - {"type": "metadata", "session_id": "...", "actions": [...]}
        - {"type": "token",    "content": "<reply text>"}
        - {"type": "token",    "content": "", "done": true}   ← end sentinel
        """
        message_content = (request.data.get('message') or '').strip()
        if not message_content:
            return Response(
                {'error': 'Message content is required.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
    
        chat_history     = request.data.get('history', [])
        session_id       = request.data.get('session_id') or ''
        recently_visited = request.data.get('recently_visited', [])
        config           = request.data.get('config', {})
        user             = request.user if request.user.is_authenticated else None
    
        try:
            service = self._get_service()
    
            async def async_streamer():
                """
                Wrap the synchronous stream_response generator so it works with
                Django's ASGI StreamingHttpResponse.
    
                Why is this needed?
                StreamingHttpResponse under ASGI (Daphne/Uvicorn) expects an async
                generator. Our chatbot service uses a regular sync generator with
                blocking DB calls, so we iterate it via sync_to_async to avoid
                blocking the event loop.
    
                Why the safe_next sentinel?
                Calling next() on an exhausted generator raises StopIteration.
                Inside an async generator, StopIteration is converted to
                RuntimeError by Python's async machinery. We catch it early and
                return None as a "done" sentinel instead.
                """
                sync_gen = service.stream_response(
                    user=user,
                    current_message=message_content,
                    chat_history=chat_history,
                    session_id=session_id,
                    recently_visited=recently_visited,
                    config=config,
                )
    
                def safe_next(g):
                    """Advance g by one step; return None when exhausted."""
                    try:
                        return next(g)
                    except StopIteration:
                        return None
    
                while True:
                    chunk = await sync_to_async(safe_next)(sync_gen)
                    if chunk is None:
                        break
                    yield chunk
    
            response = StreamingHttpResponse(
                async_streamer(),
                content_type='text/event-stream',
            )
            # Prevent proxy / CDN buffering from swallowing chunks mid-stream
            response['Cache-Control']    = 'no-cache'
            response['X-Accel-Buffering'] = 'no'   # Nginx passthrough
            return response
    
        except Exception as e:
            logger.exception(f"Chatbot stream_message error: {e}")
            return Response(
                {'error': 'Streaming unavailable.'},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )
    


class UploadDocView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        file = request.FILES.get("file")
        if not file:
            return Response({"error": "No document uploaded"}, status=status.HTTP_400_BAD_REQUEST)

        filename = file.name
        ext = os.path.splitext(filename)[1].lower()
        content = ""
        page_count = 0

        try:
            client = Groq(api_key=os.getenv("GROQ_API_KEY"))
            
            if ext == ".pdf":
                pdf_bytes = file.read()
                doc = fitz.open(stream=pdf_bytes, filetype="pdf")
                page_count = len(doc)
                text_content = []

                for page in doc:
                    # Normal text
                    text_content.append(page.get_text())

                    # Groq Vision for embedded images
                    for img in page.get_images(full=True):
                        xref = img[0]
                        pix = fitz.Pixmap(doc, xref)
                        if pix.n < 5:
                            img_bytes = pix.tobytes("png")
                        else:
                            pix = fitz.Pixmap(fitz.csRGB, pix)
                            img_bytes = pix.tobytes("png")
                        pix = None

                        import base64
                        encoded_image = base64.b64encode(img_bytes).decode("utf-8")
                        image_url = f"data:image/png;base64,{encoded_image}"

                        prompt = """
                        Please extract all text visible in this image verbatim. 
                        Then, after the text, provide a highly detailed description of what is happening or shown in the image to be used for search queries later.
                        """
                        response = client.chat.completions.create(
                            model="meta-llama/llama-4-scout-17b-16e-instruct",
                            messages=[
                                {
                                    "role": "user",
                                    "content": [
                                        {"type": "text", "text": prompt},
                                        {"type": "image_url", "image_url": {"url": image_url}}
                                    ]
                                }
                            ],
                            temperature=0.1,
                            max_tokens=1024
                        )
                        extracted_info = response.choices[0].message.content
                        if extracted_info.strip():
                            text_content.append(extracted_info)

                content = "\n".join(text_content)
                doc.close()

            elif ext == ".docx":
                doc = docx.Document(file)
                text_content = [para.text for para in doc.paragraphs]

                # Groq Vision for inline images
                for rel in doc.part.rels.values():
                    if "image" in rel.reltype:
                        img_bytes = rel.target_part.blob
                        import base64
                        encoded_image = base64.b64encode(img_bytes).decode("utf-8")
                        image_url = f"data:image/png;base64,{encoded_image}"

                        prompt = """
                        Please extract all text visible in this image verbatim. 
                        Then, after the text, provide a highly detailed description of what is happening or shown in the image to be used for search queries later.
                        """
                        response = client.chat.completions.create(
                            model="meta-llama/llama-4-scout-17b-16e-instruct",
                            messages=[
                                {
                                    "role": "user",
                                    "content": [
                                        {"type": "text", "text": prompt},
                                        {"type": "image_url", "image_url": {"url": image_url}}
                                    ]
                                }
                            ],
                            temperature=0.1,
                            max_tokens=1024
                        )
                        extracted_info = response.choices[0].message.content
                        if extracted_info.strip():
                            text_content.append(extracted_info)

                content = "\n".join(text_content)

            elif ext == ".odt":
                doc = load(file)
                text_content = []

                # Normal text
                paras = doc.getElementsByType(text.P)
                text_content.extend([teletype.extractText(p) for p in paras])

                # Groq Vision for embedded images
                images = doc.getElementsByType(draw.Image)
                for img in images:
                    href = img.getAttribute("xlink:href")
                    if href and href.startswith("Pictures/"):
                        image_part = doc.getPart(href)
                        img_bytes = image_part.data
                        import base64
                        encoded_image = base64.b64encode(img_bytes).decode("utf-8")
                        image_url = f"data:image/png;base64,{encoded_image}"

                        prompt = """
                        Please extract all text visible in this image verbatim. 
                        Then, after the text, provide a highly detailed description of what is happening or shown in the image to be used for search queries later.
                        """
                        response = client.chat.completions.create(
                            model="meta-llama/llama-4-scout-17b-16e-instruct",
                            messages=[
                                {
                                    "role": "user",
                                    "content": [
                                        {"type": "text", "text": prompt},
                                        {"type": "image_url", "image_url": {"url": image_url}}
                                    ]
                                }
                            ],
                            temperature=0.1,
                            max_tokens=1024
                        )
                        extracted_info = response.choices[0].message.content
                        if extracted_info.strip():
                            text_content.append(extracted_info)

                content = "\n".join(text_content)
            elif ext == ".txt":
                content = file.read().decode("utf-8", errors="ignore")
            elif ext == ".csv":
                decoded = file.read().decode("utf-8", errors="ignore")
                reader = csv.reader(io.StringIO(decoded))
                content = "\n".join([", ".join(row) for row in reader])
            else:
                return Response({"error": f"Unsupported file type: {ext}"}, status=status.HTTP_400_BAD_REQUEST)
        except Exception as e:
            logger.error(f"Failed to parse file: {e}")
            return Response({"error": f"Failed to parse file: {str(e)}"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        if not content.strip():
            return Response({"error": "No text could be extracted from this file."}, status=status.HTTP_400_BAD_REQUEST)

        # Store embeddings with metadata in Pinecone
        metadata = {"file_type": ext, "page_count": page_count, "type": "document"}
        success = store_embedding(filename, content, str(request.user.user_id), metadata=metadata)

        if success:
            return Response({"status": "document stored", "filename": filename}, status=status.HTTP_201_CREATED)
        return Response({"error": "Failed to store document context."}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class UploadImageView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        image = request.FILES.get("file")
        if not image:
            return Response({"error": "No image uploaded"}, status=status.HTTP_400_BAD_REQUEST)

        try:
            client = Groq(api_key=os.getenv("GROQ_API_KEY"))
            
            # Read image to base64 for Groq Vision
            img_bytes = image.read()
            encoded_image = base64.b64encode(img_bytes).decode("utf-8")
            image_url = f"data:image/{image.content_type.split('/')[-1]};base64,{encoded_image}"

            prompt = """
            Please extract all text visible in this image verbatim. 
            Then, after the text, provide a highly detailed description of what is shown in the image (products, styles, colors, etc.) 
            to be used for search queries later.
            """
            
            response = client.chat.completions.create(
                model="meta-llama/llama-4-scout-17b-16e-instruct",
                messages=[
                    {
                        "role": "user",
                        "content": [
                            {"type": "text", "text": prompt},
                            {"type": "image_url", "image_url": {"url": image_url}}
                        ]
                    }
                ],
                temperature=0.1,
                max_tokens=1024
            )
            extracted_info = response.choices[0].message.content
            
            # Store in Pinecone
            metadata = {"type": "image", "content_type": image.content_type}
            success = store_embedding(f"img_{image.name}", extracted_info, str(request.user.user_id), metadata=metadata)

            if success:
                response_data = {"status": "image context stored", "description": extracted_info[:100] + "..."}
                
                # Direct QnA support
                query = request.data.get("query")
                if query:
                    try:
                        service = AIChatbotViewSet._get_service()
                        history_json = request.data.get("history")
                        chat_history = json.loads(history_json) if history_json else []
                        session_id = request.data.get("session_id")
                        
                        ai_result = service.generate_response(
                            user=request.user,
                            current_message=query,
                            chat_history=chat_history,
                            session_id=session_id
                        )
                        response_data["ai_response"] = ai_result.get("reply")
                        response_data["thoughts"] = ai_result.get("thoughts")
                    except Exception as ai_err:
                        logger.error(f"Post-upload QnA failed: {ai_err}")
                
                return Response(response_data, status=status.HTTP_201_CREATED)
            return Response({"error": "Failed to store image context."}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        except Exception as e:
            logger.error(f"Image upload error: {e}")
            return Response({"error": f"Failed Groq Vision processing: {str(e)}"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)