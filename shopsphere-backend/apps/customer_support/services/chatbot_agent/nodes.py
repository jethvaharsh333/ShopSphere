"""
nodes.py — All LangGraph node implementations for the ShopSphere AI chatbot.

Grouped into four sections:
  1. ReAct loop   — _think_act, _run_tool
  2. Context init — _check_user_status, _gather_guest_context, _get_user_context
  3. Data fetchers — _fetch_cart/_orders/_wishlist/_addresses/_reviews,
                     _search_products, _search_faq, _get_categories,
                     _get_featured_products, _search_documents, _aggregate_context
  4. Flow control — _check_readiness, _ask_clarification, _handle_error,
                    and private helpers for upload-mention detection
"""

import logging
import re
import json
import uuid
from typing import Dict, Any, List
from datetime import timedelta

from django.db.models import Sum, Count
from django.utils import timezone
from django.core.cache import cache
from langchain_core.messages import HumanMessage

from .state import ChatbotState, IntentType, UserType
from apps.users.models import Address
from apps.orders.models import Order
from apps.catalog.models import Product, Category, ProductAttribute
from apps.interactions.models import CartItem, Wishlist, ProductReview
from apps.customer_support.utils.vector_store import query_embedding
from pgvector.django.functions import CosineDistance

logger = logging.getLogger(__name__)


# ── Intent → required data-source mapping ─────────────────────────────────────
# Used historically by the old parallel-fetch graph.
# Kept as reference; the ReAct loop decides its own tool calls at runtime.
INTENT_SOURCE_MAP: Dict[str, List[str]] = {
    IntentType.CART_QUERY.value:     ["cart"],
    IntentType.ORDER_QUERY.value:    ["orders"],
    IntentType.TRACK_ORDER.value:    ["orders"],
    IntentType.WISHLIST_QUERY.value: ["wishlist"],
    IntentType.ADDRESS_QUERY.value:  ["addresses"],
    IntentType.REVIEW_QUERY.value:   ["reviews"],
    IntentType.PRODUCT_QUERY.value:  ["catalog"],
    IntentType.PRICE_CHECK.value:    ["catalog"],
    IntentType.AVAILABILITY.value:   ["catalog"],
    IntentType.CATEGORY_BROWSE.value: ["categories", "catalog"],
    IntentType.FILTERED_PRODUCT_QUERY.value: ["catalog"],
    IntentType.RECOMMENDATION.value: ["catalog", "categories", "featured"],
    IntentType.GENERAL_HELP.value:   ["faq", "categories"],
    IntentType.RETURN_POLICY.value:  ["faq"],
    IntentType.SHIPPING_INFO.value:  ["faq"],
    IntentType.PAYMENT_QUERY.value:  ["faq"],
    IntentType.ACCOUNT_HELP.value:   [],
    IntentType.UNKNOWN.value:        ["catalog"],
    
}


class ChatbotNodes:
    """
    Mixin that provides every LangGraph node as a method.
    Mixed into AIChatbotService so nodes can access self.llm and
    self.embedding_service without circular imports.
    """

    # Keywords used to detect references to user-uploaded files / images
    DOCUMENT_QUERY_TERMS = (
        "document", "doc", "file", "pdf", "report", "chapter", "summary",
        "summarize", "text", "uploaded", "attachment", "attached",
    )
    IMAGE_QUERY_TERMS = (
        "image", "photo", "picture", "pic", "poster", "screenshot", "banner",
        "flyer", "visual", "logo", "brand", "shown", "visible", "look like",
    )

    # ══════════════════════════════════════════════════════════════════════════
    # SECTION 1 — ReAct Loop
    # ══════════════════════════════════════════════════════════════════════════

    def _run_tool(self, tool_name: str, args: Dict, state: ChatbotState) -> str:
        """
        Dispatch a named tool call and return its result as a compact JSON string
        suitable for appending to the ReAct scratchpad.
        """
        try:
            if tool_name == "fetch_cart":
                res = self._fetch_cart(state).get("customer_cart", {})
                items = [
                    {'Name': i['name'], 'Qty': i['quantity'], 'Sub': i['subtotal']}
                    for i in res.get('items', [])
                ]
                return f"Cart total: ₹{res.get('total', 0)}. Items: {json.dumps(items)}"

            elif tool_name == "fetch_orders":
                res = self._fetch_orders(state).get("customer_orders", [])
                return json.dumps([
                    {
                        "No": o["order_number"],
                        "Status": o["status"],
                        "Total": o["total"],
                        "Date": o.get("date"),
                        "Items_Count": o.get("items_count", 0),
                        "Items": o.get("items", [])
                    }
                    for o in res
                ])

            elif tool_name == "fetch_wishlist":
                res = self._fetch_wishlist(state).get("customer_wishlist", [])
                return json.dumps([{"Name": w["name"], "Price": w["price"]} for w in res])

            elif tool_name == "fetch_addresses":
                res = self._fetch_addresses(state).get("customer_addresses", [])
                return json.dumps(res)

            elif tool_name == "fetch_reviews":
                res = self._fetch_reviews(state).get("customer_reviews", [])
                return json.dumps([
                    {"Product": r["product_name"], "Rating": r["rating"], "Comment": r["comment"]}
                    for r in res
                ])
            
            # Inside nodes.py -> _run_tool method

            elif tool_name == "fetch_categories":
                res = self._get_categories(state).get("category_info", [])
                return json.dumps([
                    {"Name": c["name"], "Products": c["product_count"], "Sample": c["sample_product"]} 
                    for c in res
                ])

            elif tool_name == "search_catalog":
                # Override just the fields _search_products needs for a clean vector search
                temp_state = state.copy()
                temp_state["current_message"]       = args.get("query", state.get("current_message", ""))
                temp_state["filters"] = args.get("filters", {})
                temp_state["intent"]                = IntentType.PRODUCT_QUERY.value
                temp_state["required_data_sources"] = ["catalog"]
                res = self._search_products(temp_state).get("catalog_results", [])
                return json.dumps([
                    {
                        "Name": p["name"], "Price": p["price"],
                        "Stock": p["in_stock"], "Category": p["category"],
                        "Desc": p.get("description", "")[:50],
                    }
                    for p in res
                ])

            elif tool_name == "search_faq":
                temp_state = state.copy()
                temp_state["current_message"] = args.get("query", state.get("current_message", ""))
                res = self._search_faq(temp_state).get("faq_matches", [])
                return json.dumps([f["answer"] for f in res][:3])

            elif tool_name == "search_documents":
                # Call your RAG logic
                res = self._search_documents(state).get("document_context", [])
                if not res:
                    return "No relevant information found in uploaded documents."
                
                # Format the results for the AI's scratchpad
                return json.dumps([
                    {"Source": d.get("source"), "Content": d.get("text", "")[:200]} 
                    for d in res
                ])

            elif tool_name == "fetch_session_cart":
                res = self._gather_guest_context(state).get("session_cart", [])
                return json.dumps(res)

            else:
                return f"Error: Tool '{tool_name}' not found."

        except Exception as e:
            logger.error(f"Error running tool {tool_name}: {e}")
            return f"Error executing tool: {e}"
    
    def _think_act(self, state: ChatbotState) -> Dict:
        """
        Core ReAct node. Asks the LLM what to do next:
          • If it emits ACTION → run that tool, append result to scratchpad, loop again.
          • If it emits ANSWER → mark done=True and store the final response.
        Refined to prevent internal reasoning (THOUGHT) from leaking to the UI.
        """
        from .prompts import REACT_PROMPT, build_tools_desc

        loops      = state.get("reasoning_loops", 0)
        scratchpad = state.get("scratchpad", "")

        # 1. Safety Break — Prevent infinite tool-calling loops
        if loops > 6:
            return {
                "done": True,
                "response": (
                    "I apologize, but I am having trouble fetching all the necessary "
                    "information to answer your request right now. Please try again or contact support."
                ),
            }

        user_type = state.get("user_type", UserType.GUEST.value)

        # 2. Build a compact profile string for context
        profile_parts = []
        if user_type == UserType.CUSTOMER.value:
            ctx = state.get("user_context", {})
            profile_parts.append(f"Name: {ctx.get('user_name', 'Customer')}")
            profile_parts.append(f"Member since: {ctx.get('member_since', 'Unknown')}")
            profile_parts.append(f"Total spent: ₹{ctx.get('total_spent', 0)}")
            profile_parts.append(f"Total orders: {ctx.get('total_orders', 0)}")
        else:
            profile_parts.append("Guest User")

        # 3. Format last 3 turns of conversation (6 messages)
        history       = state.get("chat_history") or []
        history_lines = []
        for msg in history[-6:]:
            role    = msg.get("role", "")
            content = (msg.get("content") or "")[:200].strip()
            label   = "Assistant" if role in ("assistant", "ai") else "User"
            history_lines.append(f"{label}: {content}")

        prompt = REACT_PROMPT.format(
            tools_description = build_tools_desc(user_type),
            profile_details   = " | ".join(profile_parts) or "None",
            scratchpad        = scratchpad if scratchpad else "No tool calls made yet.",
            chat_history      = "\n".join(history_lines) if history_lines else "(no prior conversation)",
            user_query        = state.get("current_message", ""),
        )

        try:
            if not (hasattr(self, "llms") and self.llms):
                return {"done": True, "response": "LLM not initialized properly."}

            config = state.get("graph_config", {})
            model_choice = config.get("model", "openai/gpt-oss-120b")
            active_llm = self.llms.get(model_choice, self.llm)

            stream_queue = state.get("stream_queue")

            # 4. Invoke LLM with Stop Sequences to force turn-based reasoning
            response_stream = active_llm.stream(
                [HumanMessage(content=prompt)],
                stop=["Observation:", "USER:", "Assistant:"]
            )
            
            text = ""
            is_answering = False
            has_emitted_thought = False
            answer_yielded_len = 0
            
            for chunk in response_stream:
                text += chunk.content
                
                if not has_emitted_thought and stream_queue:
                    if "\nACTION:" in text or "\nANSWER:" in text or "\nTHOUGHT:" in text:
                        all_t = re.findall(r'(?i)THOUGHT:\s*(.*?)(?=\n(?:ACTION|ANSWER|THOUGHT):|$)', text, re.DOTALL)
                        if all_t:
                            stream_queue.put({"type": "thought", "content": all_t[0].strip(), "node": "think_act"})
                            has_emitted_thought = True

                if not is_answering and "ANSWER:" in text:
                    act_idx = text.find("ACTION:")
                    ans_idx = text.find("ANSWER:")
                    if act_idx == -1 or act_idx > ans_idx:
                        is_answering = True
                
                if is_answering and stream_queue:
                    answer_part = text.split("ANSWER:", 1)[-1]
                    if answer_yielded_len == 0:
                        lstripped = answer_part.lstrip()
                        if not lstripped:
                            continue
                        answer_part = lstripped
                        
                    new_text = answer_part[answer_yielded_len:]
                    if new_text:
                        stream_queue.put({"type": "token", "content": new_text})
                        answer_yielded_len += len(new_text)

            text = text.strip()

            # 5. Robust Extraction logic
            # Extract the last THOUGHT (using findall for cases with multiple tags)
            all_thoughts = re.findall(r'(?i)THOUGHT:\s*(.*?)(?=\n(?:ACTION|ANSWER|THOUGHT):|$)', text, re.DOTALL)
            thought = all_thoughts[-1].strip() if all_thoughts else "Processing..."

            logger.info(f"[ReAct Loop {loops + 1}] {thought}")

            new_steps = state.get("reasoning_steps", []).copy()
            new_steps.append(thought)

            act_idx = text.find("ACTION:")
            ans_idx = text.find("ANSWER:")

            # 6. Dispatcher Branching
            
            # CASE A: Explicit Tool Call (Prioritized if both exist)
            if act_idx != -1 and (ans_idx == -1 or act_idx < ans_idx):
                action_match = re.search(r'ACTION:\s*([a-zA-Z_0-9]+)', text, re.IGNORECASE)
                args_match   = re.search(r'ARGS:\s*(\{.*?\})', text, re.DOTALL | re.IGNORECASE)

                tool_name = action_match.group(1).strip() if action_match else "unknown"
                arg_str   = args_match.group(1).strip()   if args_match   else "{}"

                try:
                    tool_args = json.loads(arg_str)
                except Exception:
                    logger.warning(f"ReAct loop produced invalid JSON args for {tool_name}: {arg_str}")
                    tool_args = {}

                tool_result    = self._run_tool(tool_name, tool_args, state)
                new_scratchpad = scratchpad + f"\nObservation: [{tool_name}({tool_args})] => {tool_result}"

                return {
                    "done":            False,
                    "scratchpad":      new_scratchpad,
                    "reasoning_steps": new_steps,
                    "reasoning_loops": loops + 1,
                }
                
            # CASE B: Standard Answer
            elif ans_idx != -1:
                answer = text.split("ANSWER:", 1)[-1].strip()
                return {
                    "done":           True,
                    "response":       answer,
                    "reasoning_steps": new_steps,
                    "reasoning_loops": loops + 1,
                }

            # CASE C: Fallback — Logic to handle "Thought Leakage"
            # If the model gives a substantial response but forgot tags, treat it as the answer.
            # CASE C: Fallback — Logic to handle "Thought Leakage" or Stalls
            else:
                cleaned_response = re.sub(r'(?i)THOUGHT(\s*\d+)?:\s*', '', text).strip()
                
                planning_keywords = ["i need to", "i will", "i'll", "i'm waiting", "let me", "i should", "fetching", "returning"]
                is_planning = any(cleaned_response.lower().startswith(k) for k in planning_keywords)
                
                # Check for "Stalling" (Thought provided but no outcome)
                if (loops < 3) and (len(cleaned_response.split()) < 60 or is_planning):
                    # Append a hint to the scratchpad and loop again instead of ending
                    state["scratchpad"] += f"\n[SYSTEM] => Error: You provided a THOUGHT but no ACTION or ANSWER. To call a tool, you MUST output 'ACTION: tool_name' and 'ARGS: {{}}'."
                    return {
                        "done": False,
                        "scratchpad": state["scratchpad"],
                        "reasoning_loops": loops + 1,
                    }

                # Standard fallback for long, descriptive responses that forgot the tag
                logger.warning(f"ReAct format missing tags. Defaulting raw text to ANSWER.")
                return {
                    "done": True, 
                    "response": cleaned_response, 
                    "reasoning_steps": new_steps,
                    "reasoning_loops": loops + 1,
                }

        except Exception as exc:
            logger.error(f"ReAct loop error (Loop {loops + 1}): {exc}")
            return {"done": True, "response": "I'm encountering an error while analyzing your request."}    
        
    '''
    def _think_act(self, state: ChatbotState) -> Dict:
        """
        Refined ReAct node with Stall Detection and Robust Parsing.
        Prevents the model from just 'planning' without calling tools.
        """
        from .prompts import REACT_PROMPT, build_tools_desc

        loops      = state.get("reasoning_loops", 0)
        scratchpad = state.get("scratchpad", "")

        # 1. Safety Break
        if loops > 6:
            return {
                "done": True,
                "response": "I apologize, I'm having trouble getting that information. Please try again or ask something else.",
            }

        user_type = state.get("user_type", UserType.GUEST.value)
        
        # 2. Context & History (Keep your existing formatting)
        profile_parts = []
        if user_type == UserType.CUSTOMER.value:
            ctx = state.get("user_context", {})
            profile_parts.append(f"Name: {ctx.get('user_name', 'Customer')} | Spent: ₹{ctx.get('total_spent', 0)}")
        else:
            profile_parts.append("Guest User")

        history = "\n".join([f"{'Assistant' if m['role'] in ('ai','assistant') else 'User'}: {m['content'][:150]}" for m in (state.get("chat_history") or [])[-6:]])

        prompt = REACT_PROMPT.format(
            tools_description = build_tools_desc(user_type),
            profile_details   = " | ".join(profile_parts) or "None",
            scratchpad        = scratchpad if scratchpad else "No tool calls made yet.",
            chat_history      = history if history else "(no prior conversation)",
            user_query        = state.get("current_message", ""),
        )

        try:
            if not (hasattr(self, "llm") and self.llm):
                return {"done": True, "response": "LLM not initialized properly."}

            response = self.llm.invoke([HumanMessage(content=prompt)], stop=["Observation:", "USER:"])
            text = response.content.strip()

            # 3. Robust Tag Extraction
            all_thoughts = re.findall(r'(?i)THOUGHT:\s*(.*?)(?=\n(?:ACTION|ANSWER|THOUGHT):|$)', text, re.DOTALL)
            thought = all_thoughts[-1].strip() if all_thoughts else "Processing..."
            
            logger.info(f"[ReAct Loop {loops + 1}] {thought}")
            new_steps = state.get("reasoning_steps", []).copy()
            new_steps.append(thought)

            # 4. Dispatch Logic
            
            # CASE A: Explicit Answer
            if "ANSWER:" in text:
                answer = text.split("ANSWER:", 1)[-1].strip()
                return {"done": True, "response": answer, "reasoning_steps": new_steps, "reasoning_loops": loops + 1}

            # CASE B: Explicit Tool Call
            elif "ACTION:" in text:
                action_match = re.search(r'ACTION:\s*([a-zA-Z_0-9]+)', text, re.IGNORECASE)
                args_match   = re.search(r'ARGS:\s*(\{.*?\})', text, re.DOTALL | re.IGNORECASE)
                tool_name = action_match.group(1).strip() if action_match else "unknown"
                arg_str   = args_match.group(1).strip() if args_match else "{}"

                try:
                    tool_args = json.loads(arg_str)
                except Exception:
                    tool_args = {}

                tool_result = self._run_tool(tool_name, tool_args, state)
                new_scratchpad = scratchpad + f"\n[{tool_name}({tool_args})] => {tool_result}"
                return {"done": False, "scratchpad": new_scratchpad, "reasoning_steps": new_steps, "reasoning_loops": loops + 1}

            # CASE C: Stall Detection & Fallback
            else:
                cleaned_response = re.sub(r'(?i)THOUGHT(\s*\d+)?:\s*', '', text).strip()
                
                # STALL CHECK: If it looks like a plan (starts with "I need to", "I will", etc.) 
                # but has no ACTION, force the model to try again.
                planning_keywords = ["i need to", "i will", "i'll use", "searching", "let me", "i should"]
                is_just_planning = any(cleaned_response.lower().startswith(k) for k in planning_keywords)

                if is_just_planning and loops < 2:
                    logger.warning("Model stalled in planning phase. Forcing re-loop.")
                    new_scratchpad = scratchpad + f"\n[SYSTEM] => Error: You only provided a THOUGHT. You MUST call a tool using ACTION: <tool_name> and ARGS: {{}}."
                    return {"done": False, "scratchpad": new_scratchpad, "reasoning_steps": new_steps, "reasoning_loops": loops + 1}

                # Final Fallback
                return {"done": True, "response": cleaned_response, "reasoning_steps": new_steps, "reasoning_loops": loops + 1}

        except Exception as exc:
            logger.error(f"ReAct error: {exc}")
            return {"done": True, "response": "I encountered an error analyzing your request."}
    '''


    # ══════════════════════════════════════════════════════════════════════════
    # SECTION 2 — Context initialisation
    # ══════════════════════════════════════════════════════════════════════════

    def _check_user_status(self, state: ChatbotState) -> ChatbotState:
        """
        Determine whether the request comes from an authenticated customer or a
        guest and set user_type / user_id / session_id accordingly.
        """
        user = state.get("user")
        if user and hasattr(user, 'is_authenticated') and user.is_authenticated:
            state["user_type"] = UserType.CUSTOMER.value
            state["user_id"]   = str(user.user_id)
        else:
            state["user_type"] = UserType.GUEST.value
            if not state.get("session_id"):
                state["session_id"] = str(uuid.uuid4())
        return state

    def _gather_guest_context(self, state: ChatbotState) -> Dict:
        """
        Load guest browsing and cart data from Django cache using session_id.
        Merges cache-based browsed products into recently_visited.
        """
        session_id = state.get("session_id", "")

        # Cart items stored in cache as [{product_id, quantity}]
        session_cart = cache.get(f"cart_{session_id}", [])
        cart_items   = []
        for item in session_cart:
            try:
                product = Product.objects.get(product_id=item['product_id'])
                cart_items.append({
                    'product_id': str(product.product_id),
                    'name':       product.name,
                    'price':      float(product.price),
                    'quantity':   item.get('quantity', 1),
                    'total':      float(product.price) * item.get('quantity', 1),
                })
            except Product.DoesNotExist:
                continue

        # Browsed product IDs stored in cache (up to last 8)
        browsed_ids      = cache.get(f"browsed_{session_id}", [])
        browsed_products = []
        for product_id in browsed_ids[-8:]:
            try:
                product = Product.objects.get(product_id=product_id)
                browsed_products.append({
                    'product_id': str(product.product_id),
                    'name':       product.name,
                    'price':      float(product.price),
                    'category':   product.category_id.name if product.category_id else None,
                })
            except Product.DoesNotExist:
                continue

        # Merge cache-browsed into recently_visited without duplicating
        recently_visited = state.get("recently_visited", [])
        existing_ids     = {p['product_id'] for p in recently_visited}
        for p in browsed_products:
            if p['product_id'] not in existing_ids:
                recently_visited.append(p)

        return {
            "session_cart":        cart_items,
            "session_browsed":     recently_visited,
            "session_preferences": cache.get(f"prefs_{session_id}", {}),
            "recently_visited":    recently_visited,
        }

    def _get_user_context(self, state: ChatbotState) -> Dict:
        """
        Fetch lightweight aggregate stats for authenticated customers (2 DB queries).
        Does NOT load any list data — that is done on demand by the ReAct tool calls.
        """
        user         = state["user"]
        member_since = user.date_joined

        total_orders_count = Order.objects.filter(user=user).count()
        total_spent        = (
            Order.objects
            .filter(user=user, status='delivered')
            .aggregate(total=Sum('total_amount'))['total'] or 0
        )

        user_name = (getattr(user, 'first_name', '') or user.email.split('@')[0]).capitalize()

        ctx = {
            "user_id":        str(user.user_id),
            "user_name":      user_name,
            "email":          user.email,
            "member_since":   member_since.strftime('%Y-%m-%d'),
            "member_days":    (timezone.now() - member_since).days,
            "total_orders":   total_orders_count,
            "total_spent":    float(total_spent),
            "email_verified": getattr(user, 'email_verified', False),
        }
        return {
            "user_context":   ctx,
            # Duplicate into customer_stats for backward-compat with prompt builder
            "customer_stats": {
                'total_orders':   total_orders_count,
                'total_spent':    float(total_spent),
                'member_since':   member_since.strftime('%Y-%m-%d'),
                'member_days':    (timezone.now() - member_since).days,
                'email_verified': getattr(user, 'email_verified', False),
            },
        }

    # ══════════════════════════════════════════════════════════════════════════
    # SECTION 3 — Data fetchers (called as ReAct tools at runtime)
    # ══════════════════════════════════════════════════════════════════════════

    def _fetch_cart(self, state: ChatbotState) -> Dict:
        """Retrieve the authenticated user's current cart from the DB."""
        user = state["user"]
        if not user:
            return {"customer_cart": {"items": [], "total": 0.0, "item_count": 0}}

        cart_qs    = CartItem.objects.filter(cart__user=user).select_related('product_id')
        cart_items = []
        cart_total = 0.0

        for item in cart_qs:
            subtotal    = float(item.product_id.price) * item.quantity
            cart_total += subtotal
            cart_items.append({
                'product_id': str(item.product_id.product_id),
                'name':       item.product_id.name,
                'price':      float(item.product_id.price),
                'quantity':   item.quantity,
                'subtotal':   subtotal,
                'in_stock':   item.product_id.quantity > 0,
            })

        logger.debug(f"[fetch_cart] {len(cart_items)} items for user {user}")
        return {"customer_cart": {"items": cart_items, "total": cart_total, "item_count": len(cart_items)}}

    def _fetch_orders(self, state: ChatbotState) -> Dict:
        """Retrieve the user's 5 most recent orders from the last 6 months."""
        user = state["user"]
        if not user:
            return {"customer_orders": []}

        six_months_ago = timezone.now() - timedelta(days=180)
        orders = (
            Order.objects
            .filter(user=user, created_at__gte=six_months_ago)
            .prefetch_related('items')
            .order_by('-created_at')[:5]
        )

        order_list = []
        for order in orders:
            items = list(order.items.all())
            order_list.append({
                'order_number':  order.order_number,
                'order_id':      str(order.order_id),
                'date':          order.created_at.strftime('%Y-%m-%d'),
                'status':        order.status,
                'payment_status':order.payment_status,
                'total':         float(order.total_amount),
                'items_count':   len(items),
                'items':         [
                    {'name': i.product_name, 'quantity': i.quantity, 'price': float(i.unit_price)}
                    for i in items[:3]
                ],
            })

        logger.debug(f"[fetch_orders] {len(order_list)} orders for user {user}")
        return {"customer_orders": order_list}

    def _fetch_wishlist(self, state: ChatbotState) -> Dict:
        """Retrieve the user's wishlist (up to 10 items)."""
        user = state["user"]
        if not user:
            return {"customer_wishlist": []}

        wishlist_qs    = Wishlist.objects.filter(user_id=user).select_related('product_id')[:10]
        wishlist_items = [
            {
                'product_id': str(w.product_id.product_id),
                'name':       w.product_id.name,
                'price':      float(w.product_id.price),
                'in_stock':   w.product_id.quantity > 0,
            }
            for w in wishlist_qs
        ]

        logger.debug(f"[fetch_wishlist] {len(wishlist_items)} items for user {user}")
        return {"customer_wishlist": wishlist_items}

    def _fetch_addresses(self, state: ChatbotState) -> Dict:
        """Retrieve all saved shipping addresses for the user."""
        user = state["user"]
        if not user:
            return {"customer_addresses": []}

        addresses = [
            {
                'type':        getattr(addr, 'address_type', 'home'),
                'line1':       addr.address_line_1,
                'city':        addr.city,
                'state':       addr.state,
                'postal_code': addr.postal_code,
                'is_default':  addr.is_default,
            }
            for addr in Address.objects.filter(user=user)
        ]

        logger.debug(f"[fetch_addresses] {len(addresses)} addresses for user {user}")
        return {"customer_addresses": addresses}

    def _fetch_reviews(self, state: ChatbotState) -> Dict:
        """Retrieve the user's 5 most recent product reviews."""
        user = state["user"]
        if not user:
            return {"customer_reviews": []}

        reviews_qs = (
            ProductReview.objects
            .filter(user_id=user)
            .select_related('product_id')
            .order_by('-created_at')[:5]
        )
        reviews = [
            {
                'product_name': r.product_id.name,
                'rating':       r.rating,
                'title':        r.title,
                'comment':      (r.comment or '')[:150],
            }
            for r in reviews_qs
        ]

        logger.debug(f"[fetch_reviews] {len(reviews)} reviews for user {user}")
        return {"customer_reviews": reviews}

    def _search_products(self, state: ChatbotState) -> Dict:
        """
        Run a vector-similarity search against the product catalog using the
        current message (or an enriched query built from recently visited products).
        Returns up to 12 results depending on query breadth.
        """
        intent           = state["intent"]
        message          = state["current_message"]
        recently_visited = state.get("recently_visited", [])
        required_sources = state.get("required_data_sources", [])
        filters = state.get("filters", {})

        catalog_intents = {
            IntentType.PRODUCT_QUERY.value,
            IntentType.PRICE_CHECK.value,
            IntentType.AVAILABILITY.value,
            IntentType.CATEGORY_BROWSE.value,   # ADD THIS
            IntentType.RECOMMENDATION.value,
            IntentType.GENERAL_HELP.value,
            IntentType.UNKNOWN.value,
        }

        should_search = (
            "catalog" in required_sources
            or intent in catalog_intents
            or bool(recently_visited)
        )
        if not should_search:
            return {"catalog_results": []}

        # Build search query — enrich with context for recommendations / vague pronouns
        search_query = message
        if intent == IntentType.RECOMMENDATION.value and recently_visited:
            visited_names = ", ".join([p.get("name", "") for p in recently_visited[:2]])
            search_query  = f"related to {visited_names} gadgets"
        elif any(w in message.lower() for w in ["them", "those", "these", "it", "price", "types", "many"]):
            visited_names = " ".join([p.get("name", "") for p in recently_visited[:3]])
            if visited_names:
                search_query = f"{visited_names} {message}".strip()

        try:
            if hasattr(self, 'embedding_service') and self.embedding_service:
                q_emb = self.embedding_service.generate_embedding(search_query)
                if q_emb:
                    limit = 12 if any(
                        w in message.lower() for w in ["all", "many", "types", "category"]
                    ) else 6

                    if not search_query.strip() or search_query.lower() in ["all", "everything", "catalog"]:
                        products = Product.objects.filter(is_active=True).order_by('-created_at')[:limit]
                    else:
                        products = Product.objects.filter(is_active=True)

                    if filters.get("category"):
                        products = products.filter(
                            category_id__name__icontains=filters["category"]
                        )

                    if filters.get("min_price"):
                        products = products.filter(price__gte=filters["min_price"])

                    if filters.get("max_price"):
                        products = products.filter(price__lte=filters["max_price"])

                    products = products.annotate(
                        distance=CosineDistance('embedding', q_emb)
                    ).order_by('distance')[:limit]

                    catalog_results = []
                    for p in products:
                        attrs    = ProductAttribute.objects.filter(product_id=p)
                        attr_list = [f"{a.name}: {a.value}" for a in attrs[:4]]
                        catalog_results.append({
                            'product_id':   str(p.product_id),
                            'name':         p.name,
                            'price':        float(p.price),
                            'description':  (p.description or '')[:250],
                            'in_stock':     p.quantity > 0,
                            'stock_quantity': p.quantity,
                            'category':     p.category_id.name if p.category_id else None,
                            'attributes':   attr_list,
                            'is_featured':  p.is_featured,
                        })

                    logger.debug(f"[search_products] {len(catalog_results)} results")
                    return {"catalog_results": catalog_results}

        except Exception as e:
            logger.error(f"Product search error: {e}")

        return {"catalog_results": []}

    def _search_faq(self, state: ChatbotState) -> Dict:
        """
        Match FAQ entries by intent first, then keyword fallback.
        Returns up to 2 matching FAQ entries.
        """
        msg_lower = str(state.get("current_message", "")).lower()
        intent    = state.get("intent")

        faq_database = [
            {"id": "return_policy",   "keywords": ["return", "refund", "exchange", "send back", "money back"], "answer": "We offer 30-day returns on most items."},
            {"id": "shipping_info",   "keywords": ["shipping", "delivery", "ship", "deliver", "arrive"],        "answer": "Free shipping on orders above ₹499."},
            {"id": "payment_methods", "keywords": ["pay", "payment", "credit card", "upi", "cod"],              "answer": "We accept major cards, UPI, and COD."},
            {"id": "track_order",     "keywords": ["track", "order status", "shipped"],                         "answer": "Track in 'My Orders'."},
            {"id": "contact_support", "keywords": ["contact", "support", "help"],                               "answer": "Contact support@shopsphere.com."},
        ]

        intent_to_faq = {
            IntentType.RETURN_POLICY.value: "return_policy",
            IntentType.SHIPPING_INFO.value: "shipping_info",
            IntentType.PAYMENT_QUERY.value: "payment_methods",
            IntentType.TRACK_ORDER.value:   "track_order",
        }

        matches = []

        # Priority: exact intent match
        if intent in intent_to_faq:
            faq_id = intent_to_faq[intent]
            for faq in faq_database:
                if faq["id"] == faq_id:
                    matches.append(faq)
                    break

        # Fallback: keyword scan
        if not matches:
            for faq in faq_database:
                if any(kw in msg_lower for kw in faq["keywords"]):
                    matches.append(faq)
                    if len(matches) >= 2:
                        break

        return {"faq_matches": matches}

    def _get_categories(self, state: ChatbotState) -> Dict:
        """Fetch categories including sub-categories so the AI sees the full store."""
        # 1. Remove parent_id__isnull=True to see ALL categories
        # 2. Use select_related to get parent names efficiently
        categories = (
            Category.objects
            .select_related('parent_id') 
            .annotate(product_count=Count('products'))
            .order_by('parent_id__name', 'name')[:30] 
        )
        print("--------------------------------------------")
        print(categories)
        category_data = []
        for cat in categories:
            # Create a breadcrumb name: "Electronics > Audio"
            full_name = f"{cat.parent_id.name} > {cat.name}" if cat.parent_id else cat.name
            
            # Get a sample product from THIS category or its children
            from django.db.models import Q
            top_p = Product.objects.filter(
                Q(category_id=cat) | Q(category_id__parent_id=cat),
                is_active=True
            ).first()

            category_data.append({
                'name': full_name,
                'product_count': cat.product_count,
                'description': (cat.description or '')[:100],
                'sample_product': f"{top_p.name} (₹{top_p.price})" if top_p else "Coming Soon"
            })
        return {"category_info": category_data}

    def _get_featured_products(self, state: ChatbotState) -> Dict:
        """Fetch the 5 most recently added featured in-stock products."""
        featured = (
            Product.objects
            .filter(is_active=True, is_featured=True, quantity__gt=0)
            .order_by('-created_at')[:5]
        )
        return {
            "featured_products": [
                {
                    'product_id': str(p.product_id),
                    'name':       p.name,
                    'price':      float(p.price),
                    'category':   p.category_id.name if p.category_id else None,
                    'in_stock':   p.quantity > 0,
                }
                for p in featured
            ]
        }

    def _search_documents(self, state: ChatbotState) -> Dict:
        """
        Query Pinecone for context from the user's uploaded documents / images.

        Applies three enhancements:
          1. Query expansion — short / vague messages are prefixed with the
             previous user turn for better recall.
          2. Visual prefix   — image-related queries get a descriptive prefix to
             improve embedding similarity against captioned image chunks.
          3. Persistence     — if no new results are found for a vague follow-up,
             the existing document_context is kept rather than wiped.
        """
        user_id = state.get("user_id")
        if not user_id:
            return {"document_context": []}

        message       = state["current_message"]
        message_lower = message.lower()
        history       = state.get("chat_history", [])

        # 1. Query expansion for short / vague messages
        query       = message
        vague_terms = ["that", "it", "this", "image", "photo", "pic", "poster", "details", "more", "tell me"]
        is_vague    = len(message.split()) < 4 or any(w in message_lower for w in vague_terms)

        if is_vague and history:
            last_user_msg = next(
                (m['content'] for m in reversed(history) if m['role'] == 'user'), ""
            )
            if last_user_msg:
                query = f"{last_user_msg} {message}"

        # 2. Visual prefix to boost image chunk similarity
        visual_keywords = [
            "doing", "girl", "person", "standing", "holding", "color", "look like",
            "showing", "background", "image", "photo", "pic", "poster", "advertisement",
            "written", "text", "brand", "name", "product", "item", "price", "sale",
            "discount", "offer", "deal", "flash sale", "what are", "who is",
        ]
        needs_visual_prefix = any(kw in message_lower for kw in visual_keywords) or is_vague
        if needs_visual_prefix:
            query = (
                "visual description of person, activity, image content, "
                f"text, brands, or prices in the image: {query}"
            )

        try:
            new_context      = query_embedding(query, str(user_id), top_k=10)
            existing_context = state.get("document_context", [])

            # 3. Persistence — don't wipe good context for a vague follow-up with no new hits
            if not new_context and existing_context and is_vague:
                logger.info("RAG: No new results for vague query, persisting existing context.")
                return {"document_context": existing_context}

            return {"document_context": new_context}

        except Exception as e:
            logger.error(f"Pinecone RAG error: {e}")
            return {"document_context": state.get("document_context", [])}

    def _aggregate_context(self, state: ChatbotState) -> Dict:
        """
        Final aggregation step after all parallel data fetches complete.
        Appends total active product count to state for the prompt.
        """
        total_p = Product.objects.filter(is_active=True).count()
        return {"contexts_ready": True, "total_products": total_p}

    # ══════════════════════════════════════════════════════════════════════════
    # SECTION 4 — Flow control helpers
    # ══════════════════════════════════════════════════════════════════════════

    def _check_readiness(self, state: ChatbotState) -> ChatbotState:
        """
        Gate node that decides whether we have enough context to respond or
        need to ask the user for clarification (e.g. guest asking for orders).
        """
        intent    = state["intent"]
        user_type = state["user_type"]

        if intent in [IntentType.ORDER_QUERY.value, IntentType.TRACK_ORDER.value]:
            if user_type == UserType.GUEST.value:
                state.update({
                    "needs_clarification":   True,
                    "clarification_question": "To check your order status, please log in or share your order number.",
                })
                return state
            if not state.get("customer_orders"):
                state.update({
                    "needs_clarification":   True,
                    "clarification_question": "I couldn't find any recent orders on your account.",
                })
                return state

        if intent == IntentType.WISHLIST_QUERY.value and user_type == UserType.GUEST.value:
            state.update({
                "needs_clarification":   True,
                "clarification_question": "Wishlists require an account. Can I recommend something instead?",
            })
            return state

        state.update({"contexts_ready": True, "needs_clarification": False})
        return state

    def _ask_clarification(self, state: ChatbotState) -> ChatbotState:
        """Return the stored clarification question as the chatbot's response."""
        state["response"] = state.get("clarification_question", "Could you please provide more details?")
        if hasattr(self, '_get_suggested_actions'):
            state["suggested_actions"] = self._get_suggested_actions(state)
        return state

    def _handle_error(self, state: ChatbotState) -> ChatbotState:
        """Emit a generic error message with basic recovery actions."""
        state["response"]          = "I'm having trouble processing your request right now. Please try again or contact support."
        state["suggested_actions"] = [
            {"text": "Contact Support", "action": "contact_support"},
            {"text": "Browse Products",  "action": "browse"},
        ]
        return state

    # ── Upload-mention detection helpers ──────────────────────────────────────

    def _message_mentions_uploaded_context(self, message: str) -> bool:
        """Return True if the message contains any file/image reference keyword."""
        message_lower = (message or "").lower()
        return any(
            term in message_lower
            for term in self.DOCUMENT_QUERY_TERMS + self.IMAGE_QUERY_TERMS
        )

    def _history_mentions_uploaded_context(self, chat_history: List[Dict[str, Any]]) -> bool:
        """
        Scan recent history for explicit upload markers or image/document keywords.
        Used to decide whether to re-query Pinecone on a short follow-up.
        """
        for msg in reversed(chat_history or []):
            content = str(msg.get("content", "")).lower()
            if "[attached document:" in content or "[attached image:" in content:
                return True
            if self._message_mentions_uploaded_context(content):
                return True
        return False

    def _should_search_documents(self, state: ChatbotState) -> bool:
        """
        Quick check used before adding 'documents' to required_data_sources.
        Returns True if the current message or a short follow-up references uploads.
        """
        message = state.get("current_message", "")
        if self._message_mentions_uploaded_context(message):
            return True

        history        = state.get("chat_history") or []
        short_followup = len(str(message).split()) <= 6
        if short_followup and self._history_mentions_uploaded_context(history):
            return True

        return False