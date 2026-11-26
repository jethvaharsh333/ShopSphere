import os
import logging
from pinecone import Pinecone, ServerlessSpec
try:
    from sentence_transformers import SentenceTransformer
except Exception:
    SentenceTransformer = None

logger = logging.getLogger(__name__)

# Pinecone Initialization
PINECONE_API_KEY = os.getenv("PINECONE_API_KEY")
HF_TOKEN = os.getenv("HF_TOKEN")
INDEX_NAME = "assistant-index"

pc = None
index = None
embedding_model = None

try:
    if PINECONE_API_KEY:
        pc = Pinecone(api_key=PINECONE_API_KEY)
        
        # Create index if it doesn't exist
        if INDEX_NAME not in [idx.name for idx in pc.list_indexes()]:
            pc.create_index(
                name=INDEX_NAME,
                dimension=384,
                metric="cosine",
                spec=ServerlessSpec(cloud="aws", region="us-east-1")
            )
        
        index = pc.Index(INDEX_NAME)
        logger.info(f"Pinecone index '{INDEX_NAME}' initialized successfully.")
    else:
        logger.warning("PINECONE_API_KEY not found. Vector store operations will be disabled.")
except Exception as e:
    logger.error(f"Failed to initialize Pinecone: {e}")

# Embedding Model Initialization (Multi-QA for better RAG)
try:
    if SentenceTransformer:
        embedding_model = SentenceTransformer(
            "sentence-transformers/multi-qa-MiniLM-L6-cos-v1",
            token=HF_TOKEN
        )
        logger.info("SentenceTransformer model loaded successfully.")
except Exception as e:
    logger.error(f"Failed to load SentenceTransformer: {e}")


def chunk_text(text, chunk_size=300, overlap=50):
    """Split text into overlapping word chunks to preserve semantic meaning."""
    words = text.split()
    chunks = []
    start = 0
    while start < len(words):
        end = start + chunk_size
        chunk_words = words[start:end]
        chunks.append(" ".join(chunk_words))
        start += chunk_size - overlap
    return chunks


def store_embedding(doc_id: str, text: str, user_id: str, metadata: dict = None):
    """Store text embeddings in Pinecone, chunking long documents."""
    if not index or not embedding_model:
        logger.error("Vector store or embedding model not initialized.")
        return False

    chunks = chunk_text(text)
    vectors = []
    
    try:
        for i, chunk in enumerate(chunks):
            # Generate embedding
            emb = embedding_model.encode(chunk).tolist()
            
            # Prepare vector metadata
            vector_metadata = {
                "text": chunk,
                "user_id": str(user_id),
                "file_name": doc_id,
                "chunk_index": i,
                "created_at": str(os.getenv("CURRENT_TIME_OVERRIDE", "")) # Optional timestamp
            }
            if metadata:
                vector_metadata.update(metadata)
                
            vectors.append({
                "id": f"u{user_id}_d{doc_id}_c{i}",
                "values": emb,
                "metadata": vector_metadata
            })
            
        # Bulk upsert
        index.upsert(vectors=vectors)
        logger.info(f"Stored {len(vectors)} chunks for document '{doc_id}' for user {user_id}")
        return True
    except Exception as e:
        logger.error(f"Error storing embedding: {e}")
        return False


def query_embedding(query: str, user_id: str, top_k: int = 10):
    """Query Pinecone for relevant chunks belonging to the given user."""
    if not index or not embedding_model:
        logger.error("Vector store or embedding model not initialized.")
        return []

    try:
        # Generate query embedding
        emb = embedding_model.encode(query).tolist()
        
        # Query Pinecone with metadata filter
        results = index.query(
            vector=emb,
            top_k=top_k,
            include_metadata=True,
            filter={"user_id": str(user_id)}
        )
        
        # Extract and return structured text chunks with source info
        context = []
        for match in results.matches:
            text = match.metadata.get("text", "")
            file_name = match.metadata.get("file_name", "Unknown Source")
            # Clean "img_" prefix if present for cleaner display
            clean_name = file_name[4:] if file_name.startswith("img_") else file_name
            context.append({"text": text, "source": clean_name})
        return context
    except Exception as e:
        logger.error(f"Error querying embedding: {e}")
        return []