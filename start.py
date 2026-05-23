#!/usr/bin/env python
"""
Quick start helper — runs the API server.
Run the agent separately: python agent/main.py dev
"""
from dotenv import load_dotenv
load_dotenv(override=True)

import uvicorn

if __name__ == "__main__":
    from database import init_db
    init_db()
    uvicorn.run("api.main:app", host="0.0.0.0", port=8000)
