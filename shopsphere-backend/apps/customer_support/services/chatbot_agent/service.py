"""
service.py — AIChatbotService: the top-level LangGraph orchestrator for ShopSphere AI.

Responsibilities
----------------
- Initialise the LLM (ChatGroq) and embedding service.
- Build the LangGraph StateGraph (ReAct loop: check_user_status → context init → think_act).
- Provide routing helpers used by conditional edges.
- Generate the final LLM response and suggested actions.
- Expose the public API: generate_response() (blocking) and stream_response() (SSE generator).
"""

import logging
import uuid
import json
import os
from typing import List, Dict, Any

from langgraph.graph import StateGraph, END
from langchain_core.messages import HumanMessage, AIMessage, SystemMessage
from langchain_groq import ChatGroq

from apps.customer_support.models import AIChatSession, AIChatMessage
from apps.catalog.services.embedding_service import EmbeddingService

from .state import ChatbotState, UserType, IntentType
from .prompts import NODE_THOUGHTS, get_system_prompt
from .nodes import ChatbotNodes

logger = logging.getLogger(__name__)


class AIChatbotService(ChatbotNodes):
    """
    Main AI chatbot service. Inherits all node implementations from ChatbotNodes
    and wires them into a LangGraph StateGraph.

    Graph shape (ReAct architecture)
    ---------------------------------
    check_user_status
        │
        ├─ guest    → gather_guest_context → think_act ─┐
        └─ customer → get_user_context     → think_act  │
                                                        │
                            ┌───────────────────────────┘
                            ▼
                        think_act  ──(done=False)──▶ think_act  (loop)
                            │
                        (done=True)
                            ▼
                           END
    """

    def __init__(self):
        # ── LLM ───────────────────────────────────────────────────────────────
        self.api_key = os.getenv("GROQ_API_KEY")
        self.llm     = None

        if not self.api_key:
            logger.warning("GROQ_API_KEY is not set. AI responses will be disabled.")
        else:
            try:
                self.llms = {
                    "openai/gpt-oss-120b": ChatGroq(
                        temperature=0.3,
                        groq_api_key=self.api_key,
                        model_name="openai/gpt-oss-120b",
                    ),
                    "llama-3.3-70b-versatile": ChatGroq(
                        temperature=0.3,
                        groq_api_key=self.api_key,
                        model_name="llama-3.3-70b-versatile",
                    )
                }
                # Default fallback
                self.llm = self.llms["openai/gpt-oss-120b"]
            except Exception as e:
                logger.error(f"Failed to initialise ChatGroq models: {e}")

        # ── Embedding service (for vector product search) ─────────────────────
        try:
            self.embedding_service = EmbeddingService()
        except Exception as e:
            logger.error(f"Failed to initialise EmbeddingService: {e}")
            self.embedding_service = None

        # ── Compile graph ─────────────────────────────────────────────────────
        self.graph = self._build_graph()

    # ══════════════════════════════════════════════════════════════════════════
    # Graph construction
    # ══════════════════════════════════════════════════════════════════════════

    def _build_graph(self) -> StateGraph:
        """
        Wire nodes and edges for the ReAct loop graph.
        The LLM decides which tools to call at runtime — there are no separate
        parallel-fetch nodes in this architecture.
        """
        builder = StateGraph(ChatbotState)

        # Nodes
        builder.add_node("check_user_status",    self._check_user_status)
        builder.add_node("gather_guest_context", self._gather_guest_context)
        builder.add_node("get_user_context",     self._get_user_context)
        builder.add_node("think_act",            self._think_act)

        # Entry point
        builder.set_entry_point("check_user_status")

        # Branch on user type immediately after status check
        builder.add_conditional_edges(
            "check_user_status",
            lambda s: s["user_type"],
            {
                UserType.GUEST.value:    "gather_guest_context",
                UserType.CUSTOMER.value: "get_user_context",
            },
        )

        # Both paths converge on the ReAct loop
        builder.add_edge("gather_guest_context", "think_act")
        builder.add_edge("get_user_context",     "think_act")

        # Loop until done=True, then exit
        builder.add_conditional_edges(
            "think_act",
            lambda s: "done" if s.get("done") else "think",
            {"think": "think_act", "done": END},
        )

        return builder.compile()

    # ══════════════════════════════════════════════════════════════════════════
    # Response generation
    # ══════════════════════════════════════════════════════════════════════════

    def _get_system_prompt_and_messages(self, state: ChatbotState) -> tuple:
        """
        Build a (system_prompt, messages_list) tuple ready for self.llm.invoke().
        Injects the last 6 history turns and the current message.
        """
        system_prompt = get_system_prompt(state)
        messages      = [SystemMessage(content=system_prompt)]

        for msg in (state.get("chat_history") or [])[-6:]:
            role    = msg.get('role', '')
            content = msg.get('content', '')
            if role == 'user':
                messages.append(HumanMessage(content=content))
            elif role in ('ai', 'assistant'):
                messages.append(AIMessage(content=content))

        messages.append(HumanMessage(content=state["current_message"]))
        return system_prompt, messages

    def _get_suggested_actions(self, state: ChatbotState) -> List[Dict]:
        """
        Build up to 4 context-aware quick-action buttons for the UI.
        Guests always see a login prompt; other actions depend on the last intent.
        """
        actions   = []
        user_type = state.get("user_type", UserType.GUEST.value)
        msg_lower = str(state.get("current_message", "")).lower()

        if user_type == UserType.GUEST.value:
            actions.append({"text": "Login / Sign Up", "action": "login"})

        if "cart" in msg_lower or state.get("customer_cart"):
            actions.append({"text": "View Cart", "action": "view_cart"})

        if not actions:
            actions.append({"text": "Browse Categories", "action": "browse"})

        return actions[:4]

    # ══════════════════════════════════════════════════════════════════════════
    # Public API
    # ══════════════════════════════════════════════════════════════════════════

    def _build_initial_state(
        self,
        user,
        current_message: str,
        chat_history: list,
        session_id: str,
        recently_visited: list,
        is_authenticated: bool,
        config: dict = None,
        stream_queue: Any = None
    ) -> dict:
        """
        Construct the initial ChatbotState dict passed into the LangGraph graph.
        Centralised here so generate_response and stream_response stay DRY.
        """
        return {
            "session_id":      session_id,
            "current_message": current_message,
            "chat_history":    chat_history,
            "user":            user if is_authenticated else None,
            "user_id":         str(user.user_id) if is_authenticated else None,
            "user_type":       UserType.CUSTOMER.value if is_authenticated else UserType.GUEST.value,
            "recently_visited": self._resolve_recently_visited(recently_visited),
            "stream_queue":    stream_queue,
            "graph_config":    config or {},
            # Guest session fields (populated by gather_guest_context if applicable)
            "session_cart":        [],
            "session_browsed":     [],
            "session_preferences": {},
            # Customer context (populated on demand via ReAct tool calls)
            "user_context": {},
            # ReAct loop state
            "scratchpad":      "",
            "done":            False,
            "reasoning_steps": [],
            "reasoning_loops": 0,
            # Response
            "error":             None,
            "response":          "",
            "suggested_actions": [],
        }

    def generate_response(
        self,
        user,
        current_message: str,
        chat_history:    list = None,
        session_id:      str  = None,
        recently_visited: list = None,
        config:          dict = None,
    ) -> Dict:
        """
        Blocking response generator. Runs the full graph synchronously and
        returns a dict with reply, actions, session_id, and debug thoughts.
        """
        is_authenticated = bool(
            user and hasattr(user, 'is_authenticated') and user.is_authenticated
        )
        try:
            session_uuid = session_id or str(uuid.uuid4())
            session, _   = AIChatSession.objects.get_or_create(
                session_id=session_uuid,
                defaults={'user': user if is_authenticated else None},
            )
            if is_authenticated and not session.user:
                session.user = user
                session.save(update_fields=['user'])

            # Load history from DB if not supplied by the caller
            if not chat_history:
                db_messages  = AIChatMessage.objects.filter(session=session).order_by('created_at')[:20]
                chat_history = [{'role': m.role, 'content': m.content} for m in db_messages]

            AIChatMessage.objects.create(session=session, role='user', content=current_message)

            initial_state = self._build_initial_state(
                user, current_message, chat_history,
                session.session_id, recently_visited, is_authenticated, config,
            )

            thoughts, final_state = [], initial_state
            for event in self.graph.stream(initial_state, stream_mode="updates"):
                node_name = list(event.keys())[0]
                steps     = event[node_name].get("reasoning_steps", [])
                thought   = steps[-1] if steps else "Gathering context..."
                if thought:
                    thoughts.append({"node": node_name, "thought": thought})
                final_state.update(event[node_name])

            response_text = final_state.get("response") or "I couldn't generate a response."

            # Debug dump (remove or gate behind a DEBUG flag in production)
            print("\n=== [DEBUG] LANGUAGE MODEL THOUGHTS ===")
            for t in thoughts:
                print(f"[{t['node']}] -> {t['thought']}")
            print("========================================\n")

            AIChatMessage.objects.create(
                session=session, role='assistant',
                content=response_text, thoughts=thoughts,
            )

            return {
                "reply":      response_text,
                "actions":    self._get_suggested_actions(final_state),
                "session_id": session.session_id,
                "thoughts":   thoughts,
            }

        except Exception as e:
            logger.error(f"Chatbot generate_response failed: {e}", exc_info=True)
            return {"reply": "I'm experiencing technical difficulties.", "session_id": session_id}

    def stream_response(
        self,
        user,
        current_message: str,
        chat_history:    list = None,
        session_id:      str  = None,
        recently_visited: list = None,
        config:          dict = None,
    ):
        """
        Streaming SSE generator. Yields JSON-encoded chunks:
          {"type": "thought",   "content": "...", "node": "..."}   — per node
          {"type": "metadata",  "session_id": "...", "actions": [...], "thoughts": [...]}
          {"type": "token",     "content": "<full reply>"}          — complete answer
          {"type": "token",     "content": "", "done": true}        — sentinel

        The graph runs to completion first (the ReAct loop is not token-streaming),
        then the complete answer is emitted as a single token chunk. True token-level
        streaming would require switching to llm.stream() inside _think_act.
        """
        is_authenticated = bool(
            user and hasattr(user, 'is_authenticated') and user.is_authenticated
        )
        try:
            session_uuid = session_id or str(uuid.uuid4())
            session, _   = AIChatSession.objects.get_or_create(
                session_id=session_uuid,
                defaults={'user': user if is_authenticated else None},
            )
            if is_authenticated and not session.user:
                session.user = user
                session.save(update_fields=['user'])

            if not chat_history:
                db_messages  = AIChatMessage.objects.filter(session=session).order_by('created_at')[:20]
                chat_history = [{'role': m.role, 'content': m.content} for m in db_messages]

            AIChatMessage.objects.create(session=session, role='user', content=current_message)

            initial_state = self._build_initial_state(
                user, current_message, chat_history,
                session.session_id, recently_visited, is_authenticated, config,
            )

            import queue
            import threading
            stream_q = queue.Queue()
            initial_state["stream_queue"] = stream_q

            thoughts, final_state_ref = [], [initial_state]

            def run_graph():
                try:
                    for event in self.graph.stream(initial_state, stream_mode="updates"):
                        node_name = list(event.keys())[0]

                        if node_name == "think_act":
                            steps   = event[node_name].get("reasoning_steps", [])
                            thought = steps[-1] if steps else "Thinking..."
                        else:
                            thought = NODE_THOUGHTS.get(node_name, "Gathering context...")

                        if thought:
                            stream_q.put({"type": "thought", "content": thought, "node": node_name})

                        final_state_ref[0].update(event[node_name])
                except Exception as ex:
                    logger.error(f"Graph stream error: {ex}", exc_info=True)
                    stream_q.put({"type": "error", "content": str(ex)})
                finally:
                    stream_q.put(None)

            threading.Thread(target=run_graph, daemon=True).start()

            tokens_streamed = False
            while True:
                item = stream_q.get()
                if item is None:
                    break
                
                if item.get("type") == "thought":
                    thoughts.append({"node": item.get("node"), "thought": item.get("content")})
                    yield json.dumps(item) + "\n"
                elif item.get("type") in ("token", "error"):
                    if item.get("type") == "token":
                        tokens_streamed = True
                    yield json.dumps(item) + "\n"
                else:
                    yield json.dumps(item) + "\n"

            final_state = final_state_ref[0]

            reply   = final_state.get("response") or "I couldn't process your request."
            actions = self._get_suggested_actions(final_state)

            AIChatMessage.objects.create(
                session=session, role='assistant',
                content=reply, thoughts=thoughts,
            )

            yield json.dumps({
                "type":       "metadata",
                "session_id": session.session_id,
                "actions":    actions,
                "thoughts":   thoughts,
            }) + "\n"
            
            if not tokens_streamed and reply:
                yield json.dumps({"type": "token",  "content": reply}) + "\n"
                
            yield json.dumps({"type": "token",  "content": "", "done": True}) + "\n"

        except Exception as e:
            logger.error(f"Chatbot stream_response failed: {e}", exc_info=True)
            yield json.dumps({"error": str(e)})

    # ══════════════════════════════════════════════════════════════════════════
    # Helpers
    # ══════════════════════════════════════════════════════════════════════════

    def _resolve_recently_visited(self, recently_visited: list) -> list:
        """
        Normalise the recently_visited payload from the frontend.
        Accepts a list of product_id strings OR dicts with a product_id/id key.
        Returns enriched dicts with name, price, and category fetched from the DB.
        """
        from apps.catalog.models import Product

        if not recently_visited or not isinstance(recently_visited, list):
            return []

        ids = [
            str(i) if not isinstance(i, dict)
            else str(i.get('product_id') or i.get('id', ''))
            for i in recently_visited
            if i
        ]

        products = (
            Product.objects
            .filter(product_id__in=ids[:10])
            .select_related('category_id')
        )

        return [
            {
                'product_id': str(p.product_id),
                'name':       p.name,
                'price':      float(p.price),
                'category':   p.category_id.name if p.category_id else "Uncategorized",
            }
            for p in products
        ]