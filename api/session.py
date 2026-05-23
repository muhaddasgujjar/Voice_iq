import os
import time

from fastapi import APIRouter, HTTPException, Query
from livekit.api import AccessToken, VideoGrants, LiveKitAPI, CreateAgentDispatchRequest

from database import SessionLocal, SessionPreference

router = APIRouter()


@router.get("/session")
async def create_session(
    business_id: str = Query(...),
    lang: str = Query("both"),    # urdu | english | both
    voice: str = Query("female"), # female | male
):
    livekit_url = os.getenv("LIVEKIT_URL")
    api_key     = os.getenv("LIVEKIT_API_KEY")
    api_secret  = os.getenv("LIVEKIT_API_SECRET")

    if not all([livekit_url, api_key, api_secret]):
        raise HTTPException(status_code=500, detail="LiveKit credentials not configured")

    # Sanitise inputs
    lang  = lang  if lang  in ("urdu", "english", "both") else "both"
    voice = voice if voice in ("female", "male")          else "female"

    room_name = f"voiceiq-{business_id}-{int(time.time())}"

    token = (
        AccessToken(api_key=api_key, api_secret=api_secret)
        .with_identity(f"caller-{int(time.time())}")
        .with_name("Caller")
        .with_grants(VideoGrants(
            room_join=True,
            room=room_name,
            can_publish=True,
            can_subscribe=True,
        ))
        .to_jwt()
    )

    # Persist caller preferences so the agent can read them from DB
    db = SessionLocal()
    try:
        db.merge(SessionPreference(room_name=room_name, lang=lang, voice=voice))
        db.commit()
    finally:
        db.close()

    # Dispatch agent to the room
    http_url = livekit_url.replace("wss://", "https://").replace("ws://", "http://")
    async with LiveKitAPI(url=http_url, api_key=api_key, api_secret=api_secret) as lk:
        await lk.agent_dispatch.create_dispatch(
            CreateAgentDispatchRequest(room=room_name, agent_name="voiceiq")
        )

    return {"token": token, "url": livekit_url, "room_name": room_name}
