
import os
import json
from langchain_groq import ChatGroq
from langchain_core.messages import SystemMessage, HumanMessage

class ReviewModerationService:
    def __init__(self):
        # We use a temperature of 0.0 for strict, deterministic JSON parsing
        self.llm = ChatGroq(
            temperature=0.0,
            groq_api_key=os.getenv("GROQ_API_KEY"),
            model_name="llama-3.1-8b-instant"
        ).bind(response_format={"type": "json_object"})
        
        self.system_prompt = """You are an automated content moderation AI for an E-Commerce platform.
            Your job is to analyze product reviews for violations of community guidelines.

            Guidelines: Reject the review if it contains ANY of the following:
            - Profanity, hate speech, or offensive language.
            - Spam, advertisements, or links to external websites.
            - Personal Identifiable Information (PII) like phone numbers or addresses.
            - Completely irrelevant gibberish.

            Analyze the following review and respond ONLY in valid JSON format with the following exact keys:
            "is_safe": boolean (true if the review passes all guidelines, false if it violates any)
            "reason": string (if is_safe is false, provide a short 1-sentence explanation of which rule was violated. If is_safe is true, leave empty)
        """

    def moderate_review(self, review_text: str) -> tuple[bool, str]:
        """
        Runs the review text through the LLM. 
        Returns (is_safe: bool, reason: str)
        """
        if not review_text or not review_text.strip():
            return True, ""
            
        messages = [
            SystemMessage(content=self.system_prompt),
            HumanMessage(content=f"Review to moderate:\n{review_text}")
        ]
        
        try:
            response = self.llm.invoke(messages)
            content = response.content.strip()
            
            result = json.loads(content)
            
            is_safe = result.get("is_safe", True)
            reason = result.get("reason", "")
            
            return is_safe, reason
            
        except Exception as e:
            # Fail open: if the AI is down or returns bad JSON, allow the review to post
            # so we don't block real customers over a system error.
            print(f"AI Moderation Error: {str(e)}")
            return True, ""
