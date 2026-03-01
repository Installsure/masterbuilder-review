"""
Vector Store — ChromaDB-based project knowledge base
Handles: embed → store → query → cite
"""
import chromadb
from chromadb.config import Settings
from sentence_transformers import SentenceTransformer
from pathlib import Path
import hashlib, json, re

DB_PATH = Path(__file__).parent.parent / "data" / "vectordb"
DB_PATH.mkdir(parents=True, exist_ok=True)

_model = None
_client = None
_collection = None

def _get_model():
    global _model
    if _model is None:
        _model = SentenceTransformer("all-MiniLM-L6-v2")
    return _model

def _get_collection():
    global _client, _collection
    if _client is None:
        _client = chromadb.PersistentClient(path=str(DB_PATH))
        _collection = _client.get_or_create_collection(
            name="masterbuilder_docs",
            metadata={"hnsw:space": "cosine"}
        )
    return _collection

def chunk_text(text: str, chunk_size: int = 500, overlap: int = 80) -> list[str]:
    """Split text into overlapping chunks."""
    words = text.split()
    chunks, i = [], 0
    while i < len(words):
        chunk = " ".join(words[i:i+chunk_size])
        if chunk.strip():
            chunks.append(chunk)
        i += chunk_size - overlap
    return chunks

def index_document(
    project_id: str,
    doc_id: str,
    filename: str,
    doc_type: str,
    text: str,
    page: int = 0,
    extra_meta: dict = None
) -> int:
    """Embed and store document chunks. Returns chunk count."""
    col = _get_collection()
    model = _get_model()
    chunks = chunk_text(text)
    if not chunks:
        return 0

    ids, embeddings, metadatas, documents = [], [], [], []
    for idx, chunk in enumerate(chunks):
        chunk_id = hashlib.md5(f"{doc_id}:{page}:{idx}".encode()).hexdigest()
        meta = {
            "project_id": project_id,
            "doc_id": doc_id,
            "filename": filename,
            "doc_type": doc_type,
            "page": page,
            "chunk_idx": idx,
        }
        if extra_meta:
            meta.update(extra_meta)
        ids.append(chunk_id)
        embeddings.append(model.encode(chunk).tolist())
        metadatas.append(meta)
        documents.append(chunk)

    col.upsert(ids=ids, embeddings=embeddings, metadatas=metadatas, documents=documents)
    return len(chunks)

def search(project_id: str, query: str, n_results: int = 6) -> list[dict]:
    """Find most relevant chunks for a query within a project."""
    col = _get_collection()
    model = _get_model()
    qvec = model.encode(query).tolist()

    try:
        results = col.query(
            query_embeddings=[qvec],
            n_results=n_results,
            where={"project_id": project_id},
        )
    except Exception:
        return []

    hits = []
    if results and results.get("documents"):
        for i, doc in enumerate(results["documents"][0]):
            meta = results["metadatas"][0][i]
            dist = results["distances"][0][i] if results.get("distances") else 1.0
            hits.append({
                "text": doc,
                "filename": meta.get("filename", ""),
                "page": meta.get("page", 0),
                "doc_type": meta.get("doc_type", ""),
                "doc_id": meta.get("doc_id", ""),
                "score": round(1 - dist, 3),
            })
    return hits

def delete_document(doc_id: str):
    """Remove all chunks for a document."""
    col = _get_collection()
    col.delete(where={"doc_id": doc_id})

def collection_stats(project_id: str) -> dict:
    """Count of indexed chunks for a project."""
    col = _get_collection()
    try:
        r = col.get(where={"project_id": project_id})
        return {"chunk_count": len(r["ids"])}
    except Exception:
        return {"chunk_count": 0}
