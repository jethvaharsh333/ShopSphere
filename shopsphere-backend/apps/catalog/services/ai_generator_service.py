import os
import logging
from langchain_core.prompts import PromptTemplate
from langchain_groq import ChatGroq

logger = logging.getLogger(__name__)

class AIGeneratorService:
    def __init__(self):
        self.api_key = os.getenv("GROQ_API_KEY")
        if not self.api_key:
            logger.warning("GROQ_API_KEY is not set. Generation will fail.")
            
        # Initialize Groq LLM (using llama3-8b-8192 as a fast, highly capable default)
        self.llm = ChatGroq(
            temperature=0.7,
            groq_api_key=self.api_key,
            model_name="llama-3.1-8b-instant"
        )
        
        # Define the prompt template
        self.prompt = PromptTemplate(
            input_variables=["name", "category", "attributes"],
            template="""You are an expert eCommerce copywriter. Your task is to write a compelling, SEO-friendly product description for our online store based on the following product details.

Product Name: {name}
Category: {category}
Attributes: {attributes}

Instructions:
1. Write a professional and engaging description that highlights the benefits of the product.
2. Ensure the tone is persuasive and easy to read.
3. Keep the length between 2 to 4 short paragraphs.
4. Do NOT include a title, greeting, or any conversational filler (like "Here is the description").
5. Return ONLY the raw product description text. 

Draft your final response below:
"""
        )
        
        # Create the Langchain LCEL chain
        self.chain = self.prompt | self.llm

    def generate_description(self, name: str, category: str, attributes: list) -> str:
        """
        Calls Groq to generate a product description based on the provided details.
        """
        try:
            # Format attributes into a readable string
            attr_string = ", ".join([f"{a.get('name')}: {a.get('value')}" for a in attributes]) if attributes else "None specified"
            
            # Invoke the chain
            response = self.chain.invoke({
                "name": name or "Unnamed Product",
                "category": category or "General",
                "attributes": attr_string
            })
            
            # The returned object is an AIMessage, we extract the string text
            return response.content.strip()
            
        except Exception as e:
            logger.error(f"Failed to generate description with Groq: {e}")
            raise Exception("AI Generation failed. Please check your GROQ_API_KEY and try again.")
