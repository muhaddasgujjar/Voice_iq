#!/usr/bin/env python
"""Seed the demo business and its RAG knowledge base."""
import sys
import os

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from database import init_db
from rag.pipeline import ingest_document

DEMO_TEXT = """City Dental Clinic - Gulberg III Lahore.
Services: General dentistry, teeth cleaning Rs.2000, root canal Rs.8000,
braces from Rs.25000, consultation Rs.500.
Timings: Monday to Saturday 9am to 8pm. Sunday closed.
Doctor: Dr. Ahmed, 15 years experience, FCPS qualified.
Location: 45-B Gulberg III, near MM Alam Road, Lahore.
Payment: Cash and credit cards accepted.
Emergency dental services available by appointment.
To book: call 0300-1234567 or ask the receptionist for appointment.
Languages: Staff speaks Urdu and English fluently.
Parking: Free parking available in front of the clinic.
Insurance: We accept EFU and Jubilee insurance."""

if __name__ == "__main__":
    print("Initializing database...")
    init_db()
    print("Seeding RAG knowledge base for city-dental...")
    chunks = ingest_document("city-dental", DEMO_TEXT)
    print(f"Done. Indexed {chunks} chunks.")
    print()
    print("Now run: python agent/main.py dev")
    print("Then open: https://agents-playground.livekit.io")
