import os
import logging
from langchain_huggingface import HuggingFaceEmbeddings

logger = logging.getLogger(__name__)

class EmbeddingService:
    def __init__(self):
        # Using a fast, lightweight local CPU model
        # all-MiniLM-L6-v2 relies entirely on local CPU resources
        # and outputs a 384-dimensional vector.
        try:
            self.embeddings_model = HuggingFaceEmbeddings(
                model_name="all-MiniLM-L6-v2"
            )
            logger.info("Successfully loaded local CPU embedding model (all-MiniLM-L6-v2).")
        except Exception as e:
            logger.error(f"Failed to load HuggingFace model: {e}")
            self.embeddings_model = None

    def generate_embedding(self, text: str) -> list[float]:
        """
        Generates a 384-dimensional float array embedding for the given text using local CPU.
        """
        if not text.strip():
            logger.warning("Empty string provided for embedding. Returning empty list.")
            return []
            
        if not self.embeddings_model:
            logger.error("Embedding model is not loaded. Cannot generate embedding.")
            return []

        try:
            return self.embeddings_model.embed_query(text)
        except Exception as e:
            logger.error(f"Failed to generate embedding: {e}")
            return []
            
    def generate_product_embedding_text(self, product) -> str:
        """
        Helper method to construct the rich text string that represents the product.
        This string perfectly formats the product's details for optimal vector retrieval.
        """
        parts = []
        parts.append(f"Product Name: {product.name}")
        
        if product.category_id:
            parts.append(f"Category: {product.category_id.name}")
            
        if product.description:
            parts.append(f"Description: {product.description}")
            
        # Add attributes dynamically (e.g., 'Color: Red', 'Size: M')
        attributes = product.attributes.all()
        for attr in attributes:
            parts.append(f"{attr.name}: {attr.value}")
            
        return " | ".join(parts)
