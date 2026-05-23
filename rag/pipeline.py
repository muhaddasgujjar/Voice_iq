import os
import time
from typing import Optional

import chromadb
from sentence_transformers import SentenceTransformer

EMBED_MODEL = "sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2"
CHROMA_PATH = os.path.join(os.path.dirname(os.path.dirname(__file__)), "data", "chromadb")

_model: Optional[SentenceTransformer] = None
_client: Optional[chromadb.PersistentClient] = None


def _get_model() -> SentenceTransformer:
    global _model
    if _model is None:
        _model = SentenceTransformer(EMBED_MODEL)
    return _model


def _get_client() -> chromadb.PersistentClient:
    global _client
    if _client is None:
        os.makedirs(CHROMA_PATH, exist_ok=True)
        _client = chromadb.PersistentClient(path=CHROMA_PATH)
    return _client


def _collection_name(business_id: str) -> str:
    return f"business_{business_id}"


def ingest_document(business_id: str, text: str) -> int:
    from rag.ingestion import chunk_text

    chunks = chunk_text(text)
    if not chunks:
        return 0

    model = _get_model()
    client = _get_client()

    collection = client.get_or_create_collection(
        name=_collection_name(business_id),
        metadata={"hnsw:space": "cosine"},
    )

    embeddings = model.encode(chunks, show_progress_bar=False).tolist()
    ts = int(time.time())
    ids = [f"{business_id}-{ts}-{i}" for i in range(len(chunks))]
    metadatas = [
        {"business_id": business_id, "chunk_index": i, "timestamp": ts}
        for i in range(len(chunks))
    ]

    collection.add(documents=chunks, embeddings=embeddings, ids=ids, metadatas=metadatas)
    return len(chunks)


def retrieve_context(query: str, business_id: str, k: int = 3) -> str:
    client = _get_client()
    try:
        collection = client.get_collection(name=_collection_name(business_id))
    except Exception:
        return ""

    count = collection.count()
    if count == 0:
        return ""

    model = _get_model()
    query_embedding = model.encode([query], show_progress_bar=False).tolist()[0]

    results = collection.query(
        query_embeddings=[query_embedding],
        n_results=min(k, count),
        include=["documents"],
    )

    docs = results.get("documents", [[]])[0]
    return "\n".join(docs) if docs else ""


def ingest_file(business_id: str, file_path: str) -> int:
    from rag.ingestion import parse_pdf, parse_docx, parse_txt

    ext = file_path.lower().rsplit(".", 1)[-1] if "." in file_path else "txt"
    if ext == "pdf":
        text = parse_pdf(file_path)
    elif ext == "docx":
        text = parse_docx(file_path)
    else:
        text = parse_txt(file_path)

    return ingest_document(business_id, text)
