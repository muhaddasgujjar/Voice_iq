import sys
import os

_root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if _root not in sys.path:
    sys.path.insert(0, _root)

# Windows: prevent UnicodeEncodeError when Arabic text appears in tracebacks/logs
if sys.platform == "win32":
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    sys.stderr.reconfigure(encoding="utf-8", errors="replace")

import time
from dotenv import load_dotenv
from livekit.agents import AgentSession, JobContext, WorkerOptions, cli
from livekit.plugins import groq
from agent.simple_vad import EnergyVAD

from agent.agent import VoiceIQAgent
from agent.edge_tts_plugin import EdgeTTS
from database import (
    get_business_config, init_db, save_call_record,
    check_business_limit, record_call_usage, SessionLocal, SessionPreference,
)

load_dotenv()

# ── TTS voice map ─────────────────────────────────────────────────────────────
# lang=urdu/both → Pakistani Urdu neural voices (read Arabic-script text as Urdu)
# lang=english   → British English neural voices (natural for English-only calls)

_TTS_VOICES = {
    ("urdu",    "female"): "ur-PK-UzmaNeural",
    ("urdu",    "male"):   "ur-PK-AsadNeural",
    ("both",    "female"): "ur-PK-UzmaNeural",
    ("both",    "male"):   "ur-PK-AsadNeural",
    ("english", "female"): "en-GB-LibbyNeural",
    ("english", "male"):   "en-GB-RyanNeural",
}

# ── STT language map ──────────────────────────────────────────────────────────
# Whisper language hint — must match the script the caller will speak
_STT_LANG = {
    "urdu":    "ur",
    "both":    "ur",   # Whisper handles code-switching well in Urdu mode
    "english": "en",
}


def _get_session_prefs(room_name: str) -> dict:
    db = SessionLocal()
    try:
        pref = db.query(SessionPreference).filter(
            SessionPreference.room_name == room_name
        ).first()
        return {
            "lang":  pref.lang  if pref else "both",
            "voice": pref.voice if pref else "female",
        }
    finally:
        db.close()


async def entrypoint(ctx: JobContext):
    import time as _time
    print(f"[VOICEIQ] entrypoint FIRED at {_time.time():.3f} — room={ctx.room.name}", flush=True)

    room_name   = ctx.room.name
    import re as _re
    _m = _re.match(r'^voiceiq-(.+)-\d+$', room_name)
    business_id = _m.group(1) if _m else "demo"
    call_start  = int(time.time())

    # Caller preferences stored when session was created
    prefs      = _get_session_prefs(room_name)
    lang_pref  = prefs["lang"]    # urdu | english | both
    voice_pref = prefs["voice"]   # female | male

    business_config = await get_business_config(business_id)
    allowed, limit_msg = await check_business_limit(business_id)

    # Caller's language choice overrides the business default
    if lang_pref in ("urdu", "english", "both"):
        business_config["language"] = lang_pref

    # ── TTS: voice depends on BOTH language AND gender preference ────────────
    tts_voice  = _TTS_VOICES.get((lang_pref, voice_pref), "ur-PK-UzmaNeural")
    tts_plugin = EdgeTTS(voice=tts_voice)
    print(f"[VOICEIQ] TTS={tts_voice}  STT-lang={_STT_LANG.get(lang_pref, 'ur')}", flush=True)

    # ── STT: hint Whisper to the correct language ─────────────────────────────
    stt_lang = _STT_LANG.get(lang_pref, "ur")

    session = AgentSession(
        stt=groq.STT(
            model="whisper-large-v3",
            language=stt_lang,
        ),
        llm=groq.LLM(
            model="llama-3.3-70b-versatile",
            temperature=0.3,
            max_retries=2,
        ),
        tts=tts_plugin,
        vad=EnergyVAD(),
    )

    agent = VoiceIQAgent(
        business_config,
        limit_message=limit_msg,
        voice_pref=voice_pref,
        lang_pref=lang_pref,
    )

    @session.on("error")
    def on_session_error(error):
        err_str = str(error).lower()
        if "429" in err_str or "rate" in err_str or "limit" in err_str:
            if lang_pref == "english":
                msg = "There's a brief technical issue. Please call back in 30 seconds."
            else:
                msg = "Technical issue. Please call back in 30 seconds."
            session.say(msg)

    await session.start(room=ctx.room, agent=agent)

    @ctx.room.on("participant_disconnected")
    def on_caller_left(participant):
        if participant.kind != 1:
            agent._drain_agent_responses()
            duration = int(time.time()) - call_start
            import asyncio
            if not agent._limit_message:
                asyncio.create_task(save_call_record(
                    business_id=business_id,
                    transcript=agent.transcript,
                    started_at=call_start,
                    duration_sec=duration,
                ))
            asyncio.create_task(record_call_usage(
                business_id=business_id,
                duration_sec=duration,
            ))


if __name__ == "__main__":
    init_db()
    cli.run_app(WorkerOptions(entrypoint_fnc=entrypoint, agent_name="voiceiq"))
