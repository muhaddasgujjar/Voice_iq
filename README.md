# VoiceIQ 🎙️

> AI voice agent platform for South Asian SMBs — Urdu + English, zero cloud cost, one Groq API key.

**Built by Muhammad Muhaddas** · [maiku.app](https://maiku.app) · Lahore, Pakistan

---

## What is VoiceIQ?

VoiceIQ lets any Pakistani or South Asian business deploy an AI receptionist on their phone line in 15 minutes. The agent answers calls 24/7, speaks Urdu and English (and code-switches between them naturally), answers questions from the business's own documents, books appointments, and scores leads — all for free during development using only a Groq API key.

**Target customers:** Dental clinics, real estate agencies, restaurants, law firms, e-commerce brands — any SMB that misses calls or pays a human receptionist.

---

## Tech Stack — 100% Free During Development

| Layer | Tool | Why |
|---|---|---|
| **STT** | Groq Whisper Large V3 | Your existing Groq API key. Urdu + English. 2,000 req/day free. |
| **LLM** | Groq Llama 3.3 70B | Your existing Groq API key. 14,400 req/day free. Fast, multilingual. |
| **TTS** | Groq playai-tts | Your existing Groq API key. No extra signup. |
| **Orchestration** | LiveKit Agents 1.0 | Open source. Free cloud tier (50 concurrent). |
| **RAG** | ChromaDB (local) | Runs on your machine. No cloud vector DB. |
| **Database** | SQLite → Supabase free | Zero setup. Migrate when you have clients. |
| **Backend** | FastAPI + Railway free | $5 free credits/month. Your existing stack. |
| **Frontend** | Next.js + Vercel free | Your existing stack. Free unlimited deploys. |
| **Telephony** | Browser WebRTC (Phase 1) | No Twilio needed at start. Clients open a link. |

**Total cost to build and run:** $0

---

## Project Structure

```
voiceiq/
├── agent/
│   ├── main.py              # LiveKit agent entrypoint
│   ├── agent.py             # VoiceIQAgent class (Groq STT+LLM+TTS)
│   ├── tools.py             # book_appointment, log_lead, transfer_to_human
│   └── rag_client.py        # RAG retrieval per call turn
├── rag/
│   ├── pipeline.py          # Ingest + retrieve (ChromaDB)
│   └── ingestion.py         # PDF/DOCX/TXT → chunks → embeddings
├── api/
│   ├── main.py              # FastAPI app
│   ├── calls.py             # /calls CRUD
│   ├── businesses.py        # /business config CRUD
│   └── leads.py             # /leads + scoring
├── ml/
│   └── lead_scorer.py       # Call transcript → HOT/WARM/COLD
├── frontend/
│   ├── pages/
│   │   ├── index.tsx        # Landing / onboarding
│   │   ├── dashboard.tsx    # Live call dashboard
│   │   ├── calls.tsx        # Call log + transcripts
│   │   └── leads.tsx        # ML-scored leads table
│   └── components/
├── scripts/
│   └── setup_livekit.py     # One-time LiveKit room config
├── .env.example
├── requirements.txt
└── README.md
```

---

## Quick Start

### 1. Clone and install

```bash
git clone https://github.com/muhaddasgujjar/voiceiq
cd voiceiq
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
```

### 2. Set environment variables

```bash
cp .env.example .env
# Edit .env — add your Groq API key (same one from Maiku)
```

```env
# .env
GROQ_API_KEY=your_groq_api_key_here

# LiveKit (free tier at livekit.io)
LIVEKIT_URL=wss://your-project.livekit.cloud
LIVEKIT_API_KEY=your_livekit_key
LIVEKIT_API_SECRET=your_livekit_secret

# Database
DATABASE_URL=sqlite:///./voiceiq.db

# Optional — add later when you have revenue
# TWILIO_ACCOUNT_SID=
# TWILIO_AUTH_TOKEN=
```

### 3. Run the agent

```bash
cd agent
python main.py dev
```

### 4. Test a call

Open `http://localhost:3000/call/demo` in your browser. Click "Start Call". Speak in Urdu or English. The agent will respond.

---

## Core Agent Code

```python
# agent/main.py
from livekit import agents
from livekit.agents import AgentSession, Agent
from livekit.plugins import openai, silero
from livekit.plugins.turn_detector.multilingual import MultilingualModel

class VoiceIQAgent(Agent):
    def __init__(self, business_config: dict):
        system_prompt = f"""You are {business_config['agent_name']}, 
the AI receptionist for {business_config['business_name']}.

LANGUAGE RULES:
- Mirror the caller's language exactly
- Urdu → reply Urdu | English → reply English
- Mixed (most common in Pakistan) → reply mixed naturally
- Use 'Ji', 'Aap', 'Shukriya' in Urdu
- Keep replies SHORT — max 2-3 sentences. This is a phone call.

BUSINESS INFO:
{business_config['context']}

If you don't know something, say:
'Main is baray mein sure nahi, kya main aap ka number le sakta hoon?'
"""
        super().__init__(instructions=system_prompt)

async def entrypoint(ctx: agents.JobContext):
    await ctx.connect()
    
    business_config = {
        "agent_name": "Sara",
        "business_name": "City Dental Clinic",
        "context": """
Services: General dentistry, cleaning, root canal, braces
Hours: Mon-Sat 9am-8pm, Sunday closed
Location: Gulberg III, Lahore
Fees: Consultation Rs.500, Cleaning Rs.2000, Braces from Rs.25000
For appointments: take caller name and phone number
        """
    }
    
    session = AgentSession(
        stt=openai.STT.with_groq(
            model="whisper-large-v3",
            language="ur",
        ),
        llm=openai.LLM.with_groq(
            model="llama-3.3-70b-versatile",
        ),
        tts=openai.TTS.with_groq(
            model="playai-tts",
            voice="Aaliya",
        ),
        vad=silero.VAD.load(),
        turn_detection=MultilingualModel(),
    )
    
    await session.start(room=ctx.room, agent=VoiceIQAgent(business_config))
    await session.generate_reply(
        instructions="Greet the caller warmly and briefly. Urdu preferred."
    )

if __name__ == "__main__":
    agents.cli.run_app(agents.WorkerOptions(entrypoint_fnc=entrypoint))
```

---

## How the Urdu Handling Works

Pakistani callers naturally mix Urdu and English in the same sentence — called code-switching. Example: *"Mujhe appointment chahiye for tomorrow morning, kya slot available hai?"*

**STT layer:** Groq Whisper with `language="ur"` handles both scripts and Roman Urdu. It correctly transcribes mixed sentences.

**LLM layer:** Llama 3.3 70B understands both languages natively. The system prompt instructs it to mirror the caller's language pattern — not correct it.

**TTS layer:** Groq `playai-tts` with the `Aaliya` voice handles Urdu text output naturally.

**Turn detection:** `MultilingualModel()` from LiveKit correctly detects sentence endings in Urdu (which uses different prosody than English).

---

## RAG — Business Knowledge Base

Each business gets its own ChromaDB collection namespaced by `business_id`. The onboarding flow:

1. Business owner uploads FAQ doc (PDF, DOCX, or plain text)
2. Text is chunked (400 tokens, 50 overlap) and embedded using `sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2` (free, local, supports Urdu)
3. Per call turn, the caller's speech is embedded and top-3 relevant chunks retrieved
4. Retrieved chunks are injected into LLM context as `[RELEVANT BUSINESS INFO]`

This means the agent answers from the business's actual data, not from hallucination.

---

## MVP — No Twilio Needed

**Phase 1 (now, zero cost):** Each client gets a web URL:
```
https://voiceiq.vercel.app/call/city-dental
```
They share this link on their website and WhatsApp. Customers open it on their phone browser — a WebRTC call starts immediately. No app install. No phone number needed.

**Phase 2 (when first client pays $29):** Buy a Twilio number ($1/mo). Forward the clinic's real phone number to the Twilio number → LiveKit SIP → agent. Now it works on any phone call.

---

## Requirements

```txt
# requirements.txt
livekit-agents[groq,silero,turn-detector]~=1.0
python-dotenv
chromadb
sentence-transformers
fastapi
uvicorn
sqlalchemy
pypdf
python-docx
scikit-learn
pandas
numpy
```

---

## Week-by-Week Build Plan

| Week | Goal | Done when |
|---|---|---|
| 1 | Voice core | Browser call in Urdu works end-to-end, <500ms |
| 2 | RAG integration | Agent answers from uploaded FAQ doc |
| 3 | Web interface | Shareable link per business, works on mobile |
| 4 | Dashboard | Call log + transcripts visible to business owner |
| 5 | 3 pilot clients | 3 real Lahore businesses using it live |
| 6 | Stripe + paid | First $87 MRR (3 clients × $29) |

---

## Pricing

| Plan | Price | Minutes | Features |
|---|---|---|---|
| Starter | $29/mo | 100 min | English only, call log |
| Growth | $99/mo | 500 min | Urdu+English, lead scoring |
| Business | $249/mo | Unlimited | CRM sync, analytics, priority |
| Enterprise | Custom | Unlimited | White-label, fine-tuned model |

---

## Groq Free Tier Limits

| Model | Free Limit | What it means |
|---|---|---|
| Whisper Large V3 | 2,000 req/day | ~100-200 calls/day |
| Llama 3.3 70B | 14,400 req/day | Each call uses ~10-20 requests |
| playai-tts | Included | No separate limit |

Free tier handles your first 20 clients comfortably. Upgrade when you have revenue.

---

## Built by Muhammad Muhaddas

- Portfolio: [muhammad-muhaddas.netlify.app](https://muhammad-muhaddas.netlify.app)
- GitHub: [github.com/muhaddasgujjar](https://github.com/muhaddasgujjar)
- LinkedIn: [linkedin.com/in/muhammad-muhaddas](https://linkedin.com/in/muhammad-muhaddas)
- Maiku AI: [maiku.app](https://maiku.app) — 2,000+ users, sub-500ms voice pipeline

---

*VoiceIQ is the product the Pakistani SMB market has been waiting for.*
*One Groq API key. Zero cost. Urdu + English. Live in a week.*








1. Public marketing routes
/ – Landing (Home)
Audience: Everyone (logged‑out + logged‑in).

Purpose: Explain what VoiceIQ is, show value, and send people to demo or setup.

Primary CTAs:

Hear Sara Answer Now → /call/city-dental

Start Free Setup → → /setup

Secondary CTAs:

View Pricing → /pricing

WhatsApp “Get setup help” → opens WhatsApp chat.

Rules / notes:

If user is already logged in and clicks Start Free Setup, you can either:

take them to /setup prefilled with existing data, or

redirect to /dashboard with a banner “Finish your setup in My Business”.

Hero, pricing teaser, and footer must all show PKR prices and the same plan names/limits.

/pricing – Pricing
Audience: Everyone.

Purpose: Show clear PKR “Founder’s Offer” plans and push to setup.

Content:

Starter & Growth plans in PKR, same numbers as teaser on /.

Local payment methods: Bank transfer, Easypaisa, JazzCash.

Buttons:

Start Free Setup (per plan) → /setup?plan=starter or /setup?plan=growth.

Optional: Talk to us on WhatsApp → WhatsApp.

Rules:

This page should not show app‑only links like Dashboard/Admin.

If user is already logged in and has a paid plan, you can optionally show a small “You’re on Growth” banner and route buttons to /billing instead.

/use-cases – Use cases / Stories
Audience: Everyone (educational).

Purpose: Show examples: clinics, salons, real estate, etc.

Buttons:

Hear Sara Answer Now → /call/city-dental.

Start Free Setup → /setup.

Rules:

Do not put /use-cases in the in‑app action bar; link to it as “Learn more” from dashboard or footer only.

/call/city-dental – Demo call
Audience: Everyone.

Snippet: “LIVE CALL · Connecting… End Call. Powered by VoiceIQ · Pakistan’s AI Receptionist.”

Purpose: Let visitors hear Sara handle a call for City Dental.

Buttons:

← Back → should go somewhere clear:

For visitors: back to /.

For logged‑in users: back to /dashboard.

📵 End Call – ends the demo call.

Rules / fixes:

After call ends, show a box:

“Liked what you heard? Start Free Setup → /setup”.

If call fails, show a friendly error and a “Try again” or “Contact us on WhatsApp” fallback.

2. Auth routes
/login
Audience: Visitors only (logged‑out).

Purpose: Log in existing users.

Buttons:

Log in → authenticate and redirect to /dashboard.

Forgot password? → /change-password or /forgot-password.

Rules:

If user is already logged in and visits /login, immediately redirect to /dashboard.

Page title must be “Log in – VoiceIQ”, not reused on /dashboard.

/change-password
Audience: Authenticated users.

Purpose: Let users change their password.

Buttons:

Save changes with current password + new password + confirmation.

Rules:

Require current password.

Show clear success/error messages.

Optionally log out user and force re‑login after password change.

3. App routes (authenticated)
/dashboard – Main dashboard
Audience: Authenticated business users.

Purpose: Show key stats and call list for the current business.

Elements you have now:

KPI cards (Total calls, Hot/Warm/Cool, Avg duration).

Insight message (e.g., “Upgrade for unlimited calls”).

Plan card: “Free plan — X calls used / Y calls per month”.

Calls table with expand arrow, “Updated at …”, ↻ Refresh.

Buttons / links:

Upgrade → → should go to /billing (or /pricing?inapp=1), not /setup.

↻ Refresh → reload call data.

+ Add / Edit Business → /business (see below).

🎙️ Test Call → /call/city-dental (or dynamic /call/<businessSlug>).

🔑 Change Password → /change-password.

Admin → /admin (superadmin only).

Use Cases – should be removed from this bar.

Rules / fixes:

Derive business/tenant from session; remove the free‑text business-id input for normal users.

Protect all underlying APIs (stats, calls, export) with session‑based auth; never trust a business_id query param without checking ownership.

Fix page title to “Dashboard – VoiceIQ”, not “login”.

/business (or /settings/business) – My Business
Audience: Authenticated users.

Purpose: Edit existing business info (name, address, WhatsApp, business hours, FAQs, etc.).

Buttons:

Save changes → updates business record.

Optionally, Invite another team member, etc.

Rules:

This is where My Business in nav should point, not /setup.

Make clear distinction between initial setup and editing later.

/billing (or /plans) – In‑app plans & payments
Audience: Authenticated users.

Purpose: Upgrade/downgrade plans, see current plan and usage.

Buttons:

Upgrade to Starter / Upgrade to Growth.

Show PKR prices and local payment instructions (same as /pricing).

Rules:

Upgrade button in dashboard and any “Upgrade” CTA should go here.

The plan names, prices, and call limits must match /pricing exactly.

/admin – Platform admin
Audience: You / superadmin only.

Purpose: Manage all tenants, system config, maybe monitor global stats.

Buttons:

Whatever you need as platform owner.

Rules:

Visible and accessible only if role === 'superadmin' (or similar).

Normal business users must never see this link, and direct access must return 403.

4. Role and access matrix (summary table)
Route	Public	Auth user	Superadmin	Notes
Route	Public	Auth user	Superadmin	Notes
/	✅	✅	✅	Marketing + CTAs.
/pricing	✅	✅	✅	Marketing + plan details.
/use-cases	✅	✅	✅	Educational; not in in‑app nav.
/call/:slug	✅	✅	✅	Demo/test; add clear back button.
/login	✅	➡️ /dash	➡️ /dash	Redirect logged‑in users to dashboard.
/setup	✅	✅	✅	Onboarding only (first‑time); not for upgrades.
/dashboard	❌	✅	✅	Main app; title = Dashboard, not login.
/business	❌	✅	✅	Edit business details.
/billing	❌	✅	✅	Manage plan and payments.
/change-password| ❌	✅	✅	Change password.	
/admin	❌	❌	✅	Platform‑level admin only.
If you feed this spec to Claude Code along with your routes and components, ask it to:

Update all links/CTAs to match this table.

Remove the free‑text business-id use in /dashboard and enforce session‑based tenant selection.

Fix page titles and remove leftover USD pricing text in insights.

