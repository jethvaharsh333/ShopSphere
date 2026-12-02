import os
import logging
from langchain_core.messages import SystemMessage, HumanMessage, AIMessage
from langchain_groq import ChatGroq
from apps.orders.models import Order
from apps.interactions.models import CartItem
from apps.catalog.models import Product, Category
from apps.catalog.services.embedding_service import EmbeddingService
from pgvector.django import CosineDistance

logger = logging.getLogger(__name__)

class AIChatbotService:
    def __init__(self):
        self.api_key = os.getenv("GROQ_API_KEY")
        self.llm = None
        
        if not self.api_key:
            logger.warning("GROQ_API_KEY is not set. Chatbot responses will be disabled.")
        else:
            try:
                self.llm = ChatGroq(
                    temperature=0.3, # Lower temperature for more accurate, consistent support responses
                    groq_api_key=self.api_key,
                    model_name="llama-3.1-8b-instant"
                )
            except Exception as e:
                logger.error(f"Failed to initialize ChatGroq: {e}")

    def _get_user_context(self, user) -> str:
        """
        Gathers context about the user's recent orders, cart items, and viewed products.
        """
        context_lines = []
        
        # 1. Recent Orders (last 3)
        orders = Order.objects.filter(user=user).order_by('-created_at')[:3]
        if orders.exists():
            context_lines.append("Recent Orders:")
            for order in orders:
                context_lines.append(f"- Order {order.order_id} on {order.created_at.strftime('%Y-%m-%d')}: Status={order.status}, Total=₹{order.total_amount}")
        else:
            context_lines.append("No recent orders.")
            
        # 2. Current Cart
        cart_items = CartItem.objects.filter(cart__user=user)
        if cart_items.exists():
            context_lines.append("\nCurrent Cart Items:")
            for item in cart_items:
                context_lines.append(f"- {item.product_id.name} (Qty: {item.quantity})")
        else:
            context_lines.append("\nCart is currently empty.")

        return "\n".join(context_lines)

    def _get_catalog_context(self, current_message: str) -> str:
        """
        Uses semantic search to find products relevant to the user's message.
        """
        try:
            # Generate embedding for the user's message
            embedding_service = EmbeddingService()
            query_embedding = embedding_service.generate_embedding(current_message)
            
            # Find closest 3 products
            similar_products = Product.objects.annotate(
                distance=CosineDistance('embedding', query_embedding)
            ).order_by('distance')[:3]
            
            if not similar_products:
                return "No specific catalog items highlighted for this query."
                
            # Fetch all available categories to give the AI context about store structure
            categories = Category.objects.all().values_list('name', flat=True)
            category_list = ", ".join(categories) if categories else "No categories available"
                
            context_lines = [
                f"\nStore Categories: {category_list}",
                "\nRelevant Catalog Products Found:"
            ]
            for p in similar_products:
                status = "In Stock" if p.quantity > 0 else "Out of Stock"
                desc = p.description[:100] if p.description else "No description available"
                context_lines.append(f"- {p.name} (₹{p.price}): {desc}... [{status}]")
                
            return "\n".join(context_lines)
        except Exception as e:
            logger.error(f"Failed to fetch catalog context: {e}")
            return "Catalog database temporarily unavailable."

    def generate_response(self, user, current_message: str, chat_history: list = None) -> str:
        """
        Generates a context-aware response for the user.
        chat_history is a list of dicts: [{'role': 'user'|'ai', 'content': '...'}]
        """
        try:
            # Gather contexts
            if not self.llm:
                return "I'm sorry, the AI chatbot is currently unavailable due to missing configuration. Please contact support or try again later."

            user_context = self._get_user_context(user)
            catalog_context = self._get_catalog_context(current_message)
            user_name = user.first_name or "Valued Customer"
            
            # Construct System Prompt
            system_prompt = f"""You are 'ShopSphere AI', the friendly and helpful customer service chatbot for the ShopSphere eCommerce platform.
            Your job is to answer the customer's questions concisely and accurately.
            
            You have access to the customer's real-time account context AND live catalog search results based on their current message. Use this context to personalize your answers and recommend items.
            - If they ask about an order, refer to their 'Recent Orders'. 
            - If they ask what is in their cart, refer to 'Current Cart Items'.
            - If they ask about buying something or what products we have, use the 'Relevant Catalog Products Found' to recommend items, mention their prices, and specify if they are in stock.
            
            Do not make up facts or products that aren't listed in the contexts below. If you don't know the answer, politely state that you cannot help with that right now.

            --- CUSTOMER DATA FOR {user_name} ---
            {user_context}
            
            --- LIVE CATALOG SEARCH RESULTS ---
            {catalog_context}
            ---------------------------------------
            """
            
            messages = [SystemMessage(content=system_prompt)]
            
            # Append Chat History
            if chat_history:
                for msg in chat_history:
                    role = msg.get('role')
                    content = msg.get('content')
                    if role == 'user':
                        messages.append(HumanMessage(content=content))
                    elif role == 'ai':
                        messages.append(AIMessage(content=content))

            # Append current message
            messages.append(HumanMessage(content=current_message))
            
            # Ask Groq
            response = self.llm.invoke(messages)
            
            return response.content.strip()

        except Exception as e:
            logger.error(f"Failed to generate chatbot response: {e}")
            return "I apologize, but I am currently experiencing technical difficulties and cannot process your request. Please try again later."
