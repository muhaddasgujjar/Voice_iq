async def retrieve_context(query: str, business_id: str, k: int = 3) -> str:
    # RAG disabled in agent subprocess — sentence-transformers+torch exceed Railway's
    # 512 MB free tier. Business context is already in the system prompt.
    return ""
