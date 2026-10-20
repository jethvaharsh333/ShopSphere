import React, { useEffect } from "react";
import mermaid from "mermaid";

const ChatbotArchitecture: React.FC = () => {
  useEffect(() => {
    mermaid.initialize({
      startOnLoad: true,
      theme: "default", // try "forest", "dark", "neutral"
    });
    mermaid.contentLoaded();
  }, []);

  return (
    <div className="w-full p-4">
      {/* Mermaid Diagram */}
      <div className="mermaid mb-5">
        {`

graph TB
    Start([User Sends Message]) --> CheckUser[Check User Status]
    
    CheckUser -->|Guest User| GatherGuest[Gather Guest Context<br/>- Session Cart<br/>- Browsed Products<br/>- Preferences]
    CheckUser -->|Authenticated| GetCustomer[Get User Context<br/>- Profile Stats<br/>- Member Info<br/>- Order Summary]
    
    GatherGuest --> ReActLoop
    GetCustomer --> ReActLoop
    
    subgraph ReActLoop [ReAct Reasoning Loop]
        Think[Think: Analyze What's Needed]
        Think --> Decision{Has Everything<br/>to Answer?}
        
        Decision -->|No - Need More Data| Action[Action: Call Tool]
        Action --> Tool[Execute Tool]
        
        subgraph Tools [Available Tools]
            T1[fetch_cart]
            T2[fetch_orders]
            T3[search_catalog]
            T4[search_faq]
            T5[search_documents]
            T6[fetch_categories]
            T7[fetch_wishlist]
            T8[fetch_addresses]
        end
        
        Tool --> Observe[Observation: Append Result<br/>to Scratchpad]
        Observe --> LoopCheck{Loop Count<br/>< 6?}
        LoopCheck -->|Yes| Think
        LoopCheck -->|No| SafetyBreak[Safety Break:<br/>Return Error]
        
        Decision -->|Yes - Ready| Answer[Answer: Generate Response]
    end
    
    Answer --> BuildPrompt[Build System Prompt<br/>with All Context]
    BuildPrompt --> LLM[LLM Invocation<br/>ChatGroq]
    
    LLM --> StreamResponse{Streaming<br/>Enabled?}
    
    StreamResponse -->|Yes| SSE[SSE Stream<br/>- Thoughts<br/>- Tokens<br/>- Metadata]
    StreamResponse -->|No| BlockingResp[Blocking Response]
    
    SSE --> SaveDB[Save to Database]
    BlockingResp --> SaveDB
    
    SaveDB --> End([Return to User])
    SafetyBreak --> End
    
    style ReActLoop fill:#e1f5ff
    style Tools fill:#fff4e1
    style Think fill:#d4edda
    style Answer fill:#d4edda
    style SSE fill:#f8d7da
`}
      </div>

      {/* ChatbotState Definition */}
      <div className="d-flex justify-center  bg-gray-900 text-green-200 p-4 rounded-md font-mono text-sm">
        <pre>
{`"""
state.py — Shared enums and LangGraph state schema for the ShopSphere AI chatbot.

All nodes read from and write to ChatbotState. Fields that a given node doesn't
touch are simply left unchanged by returning a partial dict.
"""

import logging
import uuid
from typing import TypedDict, List, Dict, Any, Optional
from enum import Enum

logger = logging.getLogger(__name__)


# ── Enums ─────────────────────────────────────────────────────────────────────

class UserType(Enum):
    GUEST    = 'guest'
    CUSTOMER = 'customer'


class IntentType(Enum):
    PRODUCT_QUERY = 'product_query'
    ORDER_QUERY   = 'order_query'
    CART_QUERY    = 'cart_query'
    WISHLIST_QUERY= 'wishlist_query'
    PRICE_CHECK   = 'price_check'
    AVAILABILITY  = 'availability'
    CATEGORY_BROWSE = "category_browse"
    FILTERED_PRODUCT_QUERY = "filtered_product_query"
    RECOMMENDATION= 'recommendation'
    TRACK_ORDER   = 'track_order'
    RETURN_POLICY = 'return_policy'
    SHIPPING_INFO = 'shipping_info'
    PAYMENT_QUERY = 'payment_query'
    ACCOUNT_HELP  = 'account_help'
    ADDRESS_QUERY = 'address_query'
    REVIEW_QUERY  = 'review_query'
    GENERAL_HELP  = 'general_help'
    UNKNOWN       = 'unknown'


# ── State schema ───────────────────────────────────────────────────────────────

class ChatbotState(TypedDict):
    """
    Single source of truth that flows through every LangGraph node.

    Sections
    --------
    ReAct loop      — scratchpad, done, reasoning_steps, reasoning_loops
    Request         — session_id, current_message, chat_history
    User identity   — user, user_type, user_id
    Browsing        — recently_visited
    Customer data   — user_context, customer_* fields (fetched on demand)
    Guest data      — session_cart, session_browsed, session_preferences
    Catalog / FAQ   — catalog_results, category_info, featured_products,
                      faq_matches, total_products
    Documents (RAG) — document_context
    Response        — response, suggested_actions, error
    """

    # ── ReAct loop ─────────────────────────────────────────────────────────────
    scratchpad:      str          # Accumulated tool call results for the LLM
    done:            bool         # True → graph exits, False → loop again

    # ── Request ────────────────────────────────────────────────────────────────
    session_id:      str
    current_message: str
    chat_history:    List[Dict[str, str]]   # [{'role': 'user'|'assistant', 'content': '...'}]

    # ── User identity ──────────────────────────────────────────────────────────
    user:            Optional[Any]   # Django User instance, or None for guests
    user_type:       str             # UserType.value — string for LangGraph compat
    user_id:         Optional[str]

    # ── Browsing history (passed in from the frontend) ─────────────────────────
    recently_visited: List[Dict]    # [{'product_id': '...', 'name': '...', 'price': ...}]

    # ── Lightweight customer profile (always loaded for authenticated users) ───
    user_context:    Dict           # {user_id, user_name, email, member_since,
                                    #  total_orders, total_spent, email_verified}

    # ── Customer data (fetched selectively by the ReAct tool calls) ───────────
    customer_orders:    List[Dict]
    customer_cart:      Dict        # {items: [...], total: float, item_count: int}
    customer_wishlist:  List[Dict]
    customer_reviews:   List[Dict]
    customer_addresses: List[Dict]
    customer_stats:     Dict        # Aggregate stats — mirrors user_context for prompt compat

    # ── Guest session data (loaded from Django cache) ─────────────────────────
    session_cart:        List[Dict]
    session_browsed:     List[Dict]
    session_preferences: Dict

    # ── Catalog / knowledge results ────────────────────────────────────────────
    catalog_results:   List[Dict]
    category_info:     List[Dict]
    featured_products: List[Dict]
    total_products:    int
    faq_matches:       List[Dict]

    # ── Pinecone RAG document context ──────────────────────────────────────────
    document_context: List[Dict[str, str]]   # [{'source': '...', 'text': '...'}]

    # ── Chain-of-thought reasoning ─────────────────────────────────────────────
    reasoning_steps: List[str]   # Thoughts appended by each think_act iteration
    reasoning_loops: int         # Total iterations of the ReAct loop so far

    intent: str
    required_data_sources: List[str]
    contexts_ready: bool
    needs_clarification: bool
    clarification_question: str

    # ── Response ───────────────────────────────────────────────────────────────
    response:          str
    suggested_actions: List[Dict]   # [{'text': '...', 'action': '...'}]
    error:             Optional[str]
`}
        </pre>
      </div>
    </div>
  );
};

export default ChatbotArchitecture;
