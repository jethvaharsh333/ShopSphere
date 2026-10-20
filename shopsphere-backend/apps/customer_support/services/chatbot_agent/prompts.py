"""
prompts.py — All prompt strings and system-prompt builders for the ShopSphere AI chatbot.

Sections
--------
1. NODE_THOUGHTS     — Human-readable status messages streamed to the client while
                       each LangGraph node executes.
2. System prompt     — get_system_prompt() dynamically assembles a context-rich
                       system prompt from whatever data was fetched for this turn.
3. ReAct prompts     — REACT_PROMPT template + build_tools_desc() used by _think_act.
"""

import logging
from .state import ChatbotState, UserType

logger = logging.getLogger(__name__)


# ── 1. Node status messages ────────────────────────────────────────────────────

NODE_THOUGHTS: dict = {
    "analyze_intent":            "Analyzing your request to understand the goal...",
    "check_user_status":         "Identifying user context...",
    "gather_guest_context":      "Checking your session history...",
    "get_user_context":          "Loading your profile...",
    "gather_customer_context":   "Fetching your personal data...",
    "fetch_cart":                "Fetching your cart items...",
    "fetch_orders":              "Fetching your recent orders...",
    "fetch_wishlist":            "Fetching your wishlist...",
    "fetch_addresses":           "Looking up your saved addresses...",
    "fetch_reviews":             "Loading your reviews...",
    "search_products":           "Searching our product catalog...",
    "search_documents":          "Consulting your uploaded documents...",
    "search_faq":                "Consulting our knowledge base...",
    "get_categories":            "Exploring product categories...",
    "get_featured_products":     "Looking up featured arrivals...",
    "aggregate_context":         "Bringing all the information together...",
    "check_readiness":           "Reviewing if I have everything needed...",
    "ask_clarification":         "Preparing a follow-up question...",
    "generate_guest_response":   "Crafting a helpful response...",
    "generate_customer_response":"Formatting a personalized answer...",
    "handle_error":              "Oops, something went sideways...",
}


# ── 2. System prompt ───────────────────────────────────────────────────────────

def _catalog_text(catalog_results: list, limit: int = 4) -> str | None:
    """
    Render catalog results as a markdown list.
    Returns None when the list is empty so the caller can skip the section.
    """
    lines = []
    for p in (catalog_results or [])[:limit]:
        stock = "✅ In Stock" if p.get("in_stock") else "❌ Out of Stock"
        desc  = (p.get("description") or "")[:120]
        lines.append(f"  - **{p.get('name','?')}** — ₹{p.get('price',0)} | {stock}\n    {desc}")
    return "\n".join(lines) if lines else None


def _doc_text(doc_context: list) -> str | None:
    """
    Render Pinecone RAG results as a markdown list.
    Returns None when the list is empty.
    """
    lines = [
        f"  - [From {c.get('source', 'Source')}]: {c.get('text', '')}"
        for c in (doc_context or [])
    ]
    return "\n".join(lines) if lines else None


def get_system_prompt(state: ChatbotState) -> str:
    """
    Build the system prompt for this turn.

    Only adds a section when the corresponding data is actually present —
    keeping the prompt tight and avoiding wasted context-window tokens.
    Handles both guest and authenticated customer variants.
    """
    user_type = state["user_type"]

    # ── Guest prompt ──────────────────────────────────────────────────────────
    if user_type == UserType.GUEST.value:
        recently_visited  = state.get("recently_visited")  or []
        session_cart      = state.get("session_cart")       or []
        catalog_results   = state.get("catalog_results")    or []
        faq_matches       = state.get("faq_matches")         or []
        category_info     = state.get("category_info")       or []
        featured_products = state.get("featured_products")   or []
        doc_context       = state.get("document_context")    or []

        sections = [
            "You are **ShopSphere AI** — a friendly eCommerce assistant.\n"
            "The customer is a **guest user**. Use Recently Viewed Products to make tailored recommendations."
        ]

        doc = _doc_text(doc_context)
        if doc:
            sections.append(f"## Uploaded Files Context (RAG)\n{doc}")

        if recently_visited:
            visited_text = "\n".join([
                f"  - {p.get('name','?')} (₹{p.get('price',0)}) [{p.get('category','')}]"
                for p in recently_visited[:5]
            ])
            sections.append(f"## Recently Viewed\n{visited_text}")

        if session_cart:
            cart_text = "\n".join([
                f"  - {i['name']} x{i['quantity']} = ₹{i['total']}"
                for i in session_cart
            ])
            sections.append(f"## Guest Cart\n{cart_text}")

        ct = _catalog_text(catalog_results)
        if ct:
            sections.append(f"## Live Catalog\n{ct}")

        if faq_matches:
            faq_text = "\n".join([f"  - {f['answer']}" for f in faq_matches[:2]])
            sections.append(f"## FAQ\n{faq_text}")

        meta = []
        if category_info:
            meta.append("Categories: " + ", ".join([c["name"] for c in category_info[:8]]))
        if featured_products:
            meta.append("Featured: " + ", ".join([
                f"{p['name']} (₹{p['price']})" for p in featured_products[:4]
            ]))
        total_p = state.get("total_products", 0)
        if total_p:
            meta.append(f"Total Store Products: {total_p}")
        if meta:
            sections.append("## Store Info\n" + " | ".join(meta))

        sections.append(
            "Instructions: Be friendly and concise. Use catalog data for real prices/stock. "
            "If document context is provided, use it to answer precisely."
        )
        return "\n\n".join(sections)

    # ── Customer prompt ───────────────────────────────────────────────────────
    user      = state["user"]
    user_name = (getattr(user, "first_name", "") or user.email.split("@")[0]).capitalize()

    customer_stats     = state.get("customer_stats")     or {}
    customer_orders    = state.get("customer_orders")    or []
    customer_cart_d    = state.get("customer_cart")      or {}
    customer_wishlist  = state.get("customer_wishlist")  or []
    customer_reviews   = state.get("customer_reviews")   or []
    customer_addresses = state.get("customer_addresses") or []
    recently_visited   = state.get("recently_visited")   or []
    catalog_results    = state.get("catalog_results")    or []
    faq_matches        = state.get("faq_matches")         or []
    category_info      = state.get("category_info")       or []
    featured_products  = state.get("featured_products")   or []
    doc_context        = state.get("document_context")    or []
    cart_items         = customer_cart_d.get("items", []) if isinstance(customer_cart_d, dict) else []

    sections = [f"You are **ShopSphere AI**, a personalized assistant for **{user_name}**."]

    # Compact profile header (always available after _get_user_context)
    profile_parts = []
    if customer_stats.get("total_orders") is not None:
        profile_parts.append(f"{customer_stats.get('total_orders', 0)} orders")
    if customer_stats.get("total_spent") is not None:
        profile_parts.append(f"₹{customer_stats.get('total_spent', 0):.0f} spent")
    if customer_stats.get("member_since"):
        profile_parts.append(f"member since {customer_stats['member_since']}")
    total_p = state.get("total_products", 0)
    if total_p:
        profile_parts.append(f"Platform total products: {total_p}")
    if profile_parts:
        sections.append("## Profile\n" + " | ".join(profile_parts))

    # Conditionally add each data section only when data was actually fetched
    doc = _doc_text(doc_context)
    if doc:
        sections.append(f"## Uploaded Files Context (RAG)\n{doc}")

    if customer_orders:
        orders_text = "\n".join([
            f"  - #{o['order_number']} on {o['date']}: **{o['status'].upper()}** | ₹{o['total']} ({o.get('items_count', 0)} items)"
            for o in customer_orders[:3]
        ])
        sections.append(f"## Recent Orders\n{orders_text}")

    if cart_items:
        cart_lines = "\n".join([
            f"  - {i['name']} x{i['quantity']} = ₹{float(i.get('subtotal', float(i['price']) * i['quantity'])):.0f}"
            for i in cart_items[:4]
        ])
        cart_total = customer_cart_d.get("total", 0) if isinstance(customer_cart_d, dict) else 0
        sections.append(f"## Cart (Total: ₹{float(cart_total):.0f})\n{cart_lines}")

    if customer_wishlist:
        wl = "\n".join([f"  - {w['name']} (₹{w['price']})" for w in customer_wishlist[:4]])
        sections.append(f"## Wishlist\n{wl}")

    if customer_reviews:
        rv = "\n".join([
            f"  - {r['product_name']} — {r['rating']}★: {(r.get('comment') or '')[:80]}"
            for r in customer_reviews[:3]
        ])
        sections.append(f"## Your Reviews\n{rv}")

    if customer_addresses:
        addr = "\n".join([
            f"  - {a.get('type','').capitalize()}: {a.get('line1','')}, {a.get('city','')}"
            for a in customer_addresses[:2]
        ])
        sections.append(f"## Saved Addresses\n{addr}")

    if recently_visited:
        visited = "\n".join([
            f"  - {p.get('name','?')} (₹{p.get('price',0)})" for p in recently_visited[:5]
        ])
        sections.append(f"## Recently Viewed\n{visited}")

    ct = _catalog_text(catalog_results)
    if ct:
        sections.append(f"## Product Catalog Results\n{ct}")

    if faq_matches:
        faq_text = " | ".join([f["answer"] for f in faq_matches[:2]])
        sections.append(f"## FAQ\n{faq_text}")

    meta = []
    if category_info:
        meta.append("Categories: " + ", ".join([str(c.get("name", "")) for c in category_info[:8]]))
    if featured_products:
        meta.append("Featured: " + ", ".join([
            f"{p.get('name','?')} (₹{p.get('price',0)})" for p in featured_products[:4]
        ]))
    if meta:
        sections.append("## Store Info\n" + " | ".join(meta))

    # Surface the ReAct chain-of-thought so the response-generator follows the same logic
    reasoning_steps = state.get("reasoning_steps") or []
    if reasoning_steps:
        reasoning_text = "\n".join([f"{i+1}. {step}" for i, step in enumerate(reasoning_steps)])
        sections.append(
            f"## Your Internal Reasoning\n"
            f"Before answering, you thought:\n{reasoning_text}\n\n"
            "Follow your reasoning to generate the final response."
        )

    sections.append(
        f"Instructions: Always address as **{user_name}**. "
        "Use Cart and Recent Orders for personal history questions. "
        "Use Catalog results for product searches. "
        "If RAG context is provided, answer from it precisely. "
        "Only mention sections you actually have data for."
    )
    return "\n\n".join(sections)


# ── 3. ReAct loop prompts ──────────────────────────────────────────────────────

REACT_PROMPT = """You are 'ShopSphere AI', the friendly and helpful customer service chatbot for the ShopSphere eCommerce platform.
You answer user queries by reasoning step by step. You have access to tools to fetch real-time store and user data.

## Your available tools:
{tools_description}

## Rules:
- Call ONE tool per turn.
- You must THINK before acting — write your reasoning first.
- After observing a result, REFLECT — is the answer complete, or do you need more data?
- If a result contains IDs, product names, or references you haven't fetched details for yet, fetch them.
- Stop looping when you have everything needed to answer the user fully.
- Never hardcode a plan — decide the next step based on what you just observed.
- Be friendly, concise, and format prices with the ₹ symbol.

## Output format (strict):
Respond with ONE of these two formats exactly. The labels THOUGHT, ACTION, ARGS, and ANSWER must always be uppercase and followed by a colon. Do not output anything outside of these blocks. Do NOT use the THOUGHT label more than once per turn.

### If you need to act:
THOUGHT: <your reasoning about what's missing and what to fetch next>
ACTION: <tool_name>
ARGS: <json args>

### If you have enough to answer:
THOUGHT: <your reasoning that confirms you have everything>
ANSWER: <final natural language response to the user>


---
## Known Profile Details:
{profile_details}

## Scratchpad (all results so far):
{scratchpad}

## Chat history:
{chat_history}

## User query:
{user_query}
"""


def build_tools_desc(user_type: str) -> str:
    """
    Return the tool list injected into REACT_PROMPT.
    Authenticated customers get personal-data tools; guests only get session cart.
    """
    tools = [
        "- **search_catalog**: args: {\"query\": \"<string>\", \"filters\": {\"category\": \"<string>\", \"min_price\": \"<number>\", \"max_price\": \"<number>\"}}, returns product search results.",
        "- **fetch_categories**: args: {}, returns the top 25 active categories and sub-sections. Use this to see what the store offers when the user asks for 'all' or 'other' categories."
        "- **search_faq**: args: {\"query\": \"<string>\"}, returns helpful FAQ snippets for policies.",
        "- **search_documents**: args: {\"query\": \"<string>\"}, searches the user's uploaded files, PDFs, and images for specific info.",
    ]

    if user_type == UserType.CUSTOMER.value:
        tools.extend([
            "- **fetch_cart**: args: {}, returns the user's current shopping cart items.",
            "- **fetch_orders**: args: {}, returns the user's recent order history.",
            "- **fetch_wishlist**: args: {}, returns the user's wishlist items.",
            "- **fetch_addresses**: args: {}, returns the user's saved shipping addresses.",
            "- **fetch_reviews**: args: {}, returns reviews written by the user.",
        ])
    else:
        tools.append(
            "- **fetch_session_cart**: args: {}, returns the guest user's temporary cart."
        )

    return "\n".join(tools)