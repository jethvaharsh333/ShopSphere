import logging
from pinecone import Pinecone
from django.conf import settings

logger = logging.getLogger(__name__)

def clear_user_documents(user_id: str, namespace: str = ""):
    """Clear all document embeddings for a specific user"""
    try:
        pc = Pinecone(api_key=settings.PINECONE_API_KEY)
        index = pc.Index(settings.PINECONE_INDEX_NAME)
        
        index.delete(
            filter={"user_id": {"$eq": user_id}},
            namespace=namespace
        )
        logger.info(f"Cleared documents for user {user_id}")
        return True
    except Exception as e:
        logger.error(f"Failed to clear user documents: {e}")
        return False

def clear_all_documents(namespace: str = ""):
    """Clear ALL document embeddings - use with caution!"""
    try:
        pc = Pinecone(api_key=settings.PINECONE_API_KEY)
        index = pc.Index(settings.PINECONE_INDEX_NAME)
        
        index.delete(delete_all=True, namespace=namespace)
        logger.info("Cleared all documents from Pinecone")
        return True
    except Exception as e:
        logger.error(f"Failed to clear all documents: {e}")
        return False

def get_pinecone_stats(namespace: str = ""):
    """Get statistics about stored vectors"""
    try:
        pc = Pinecone(api_key=settings.PINECONE_API_KEY)
        index = pc.Index(settings.PINECONE_INDEX_NAME)
        
        stats = index.describe_index_stats()
        return stats
    except Exception as e:
        logger.error(f"Failed to get Pinecone stats: {e}")
        return None