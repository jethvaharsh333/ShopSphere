from django.test import SimpleTestCase

from apps.customer_support.services.chatbot_agent import AIChatbotService
from apps.customer_support.services.chatbot_agent.state import IntentType


class ChatbotRoutingTests(SimpleTestCase):
    def setUp(self):
        self.service = AIChatbotService.__new__(AIChatbotService)

    def test_routes_document_question_to_rag_first(self):
        route = self.service._route_retrieval(
            {
                "intent": IntentType.GENERAL_HELP.value,
                "current_message": "Summarize the document I uploaded",
                "chat_history": [],
            }
        )

        self.assertEqual(route, "docs")

    def test_short_follow_up_after_attachment_uses_rag(self):
        route = self.service._route_retrieval(
            {
                "intent": IntentType.UNKNOWN.value,
                "current_message": "what does it say?",
                "chat_history": [
                    {"role": "user", "content": "[Attached image: poster.png]"},
                    {"role": "ai", "content": "I've received your image and can answer questions about it."},
                ],
            }
        )

        self.assertEqual(route, "docs")

    def test_document_queries_stop_after_doc_lookup(self):
        route = self.service._route_after_docs(
            {
                "intent": IntentType.PRODUCT_QUERY.value,
                "current_message": "What discount is shown in the image?",
                "chat_history": [],
            }
        )

        self.assertEqual(route, "skip")
