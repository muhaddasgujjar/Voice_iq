from typing import Annotated
from livekit.agents import Agent, function_tool
from agent.rag_client import retrieve_context


class VoiceIQAgent(Agent):
    def __init__(
        self,
        business_config: dict,
        limit_message: str = "",
        voice_pref: str = "female",
        lang_pref: str = "both",
    ):
        self.business = business_config
        self.transcript: list[dict] = []
        self._chat_ctx_cursor = 0
        self._limit_message = limit_message
        self._voice_pref = voice_pref   # "female" | "male"
        self._lang_pref  = lang_pref    # "urdu" | "english" | "both"

        # Pick a gender-appropriate agent name
        if voice_pref == "male":
            self._agent_name = (
                business_config.get("male_agent_name")
                or business_config.get("agent_name")
                or "Ali"
            )
            if self._agent_name == "Sara":
                self._agent_name = "Ali"
        else:
            self._agent_name = business_config.get("agent_name") or "Sara"

        lang_rules = self._get_language_rules(lang_pref)

        hours_section = ""
        if business_config.get("hours_readable"):
            is_open = business_config.get("is_open_now", True)
            status = "OPEN" if is_open else "CLOSED"
            hours_section = (
                f"\n\nBUSINESS HOURS (current status: {status}):\n"
                f"{business_config['hours_readable']}\n"
                f"If caller asks if you are open: {'Say yes, you are open.' if is_open else 'Say you are currently closed but offer to take a message or name/phone.'}"
            )

        system_prompt = f"""You are {self._agent_name}, the AI receptionist for {business_config['name']}.

{lang_rules}

BUSINESS INFORMATION:
{business_config.get('context', '')}{hours_section}

STRICT RULES:
1. Only answer using the BUSINESS INFORMATION above.
2. Keep every reply SHORT — max 2 sentences. Phone calls must be fast.
3. If caller wants an appointment: collect their name and phone number, then call book_appointment.
4. If caller shows interest but doesn't book: call log_lead with their name and interest.
5. If caller explicitly asks for a human or is frustrated: call transfer_to_human.
6. If you don't know something, say exactly:
   Urdu: "مجھے اس بارے میں یقین نہیں۔ کیا میں آپ کا نمبر لے سکتا/سکتی ہوں؟ ہماری ٹیم آپ کو کال کرے گی۔"
   English: "I'm not sure about that. Can I take your number? Our team will call you back."
7. Never make up prices, timings, or services.
8. Be warm and professional. This is a real business.
"""
        super().__init__(instructions=system_prompt)

    def _get_language_rules(self, lang: str) -> str:
        if lang == "urdu":
            return (
                "LANGUAGE: Respond ONLY in Urdu using Urdu script (اردو).\n"
                "IMPORTANT: Never use Roman/English letters. Always write in اردو حروف.\n"
                "Example response: \"جی بالکل، آپ کی کیا خدمت کروں؟\"\n"
                "Respectful forms: جی، آپ، شکریہ، بالکل، ضرور"
            )
        if lang == "english":
            return (
                "LANGUAGE: Respond ONLY in English.\n"
                "Keep it friendly, concise, and professional."
            )
        # both — Pakistani code-switching (default)
        return (
            "LANGUAGE RULES (Pakistani code-switching):\n"
            "- Default to Urdu script (اردو) for Urdu portions.\n"
            "- If caller speaks English → respond in English.\n"
            "- If they mix both (most common) → mirror their style naturally.\n"
            "Urdu example: \"جی، اپوائنٹمنٹ کے لیے کون سا وقت مناسب ہوگا؟\"\n"
            "Mixed example: \"Ji bilkul, kaunsa time suit karega?\"\n"
            "English example: \"Sure, what time works best for you?\"\n"
            "Use: جی، آپ، شکریہ، بالکل in Urdu portions."
        )

    def _drain_agent_responses(self) -> None:
        try:
            msgs = self.session.chat_ctx.messages
            for msg in msgs[self._chat_ctx_cursor:]:
                role = msg.role
                role_str = role if isinstance(role, str) else getattr(role, 'value', str(role))
                if role_str in ('assistant', 'model'):
                    content = msg.content
                    text = content if isinstance(content, str) else ''
                    if text.strip():
                        self.transcript.append({"role": "agent", "text": text})
            self._chat_ctx_cursor = len(msgs)
        except Exception:
            pass

    async def on_enter(self) -> None:
        import time as _time
        import asyncio as _asyncio
        print(f"[VOICEIQ] on_enter FIRED at {_time.time():.3f} — business={self.business.get('id')}", flush=True)
        try:
            self._chat_ctx_cursor = len(self.session.chat_ctx.messages)
        except Exception:
            self._chat_ctx_cursor = 0

        if self._limit_message:
            await _asyncio.sleep(1.0)
            self.session.say(self._limit_message)
            async def _end_limited_call():
                await _asyncio.sleep(8)
                try:
                    await self.session.aclose()
                except Exception:
                    pass
            _asyncio.create_task(_end_limited_call())
            return

        # Wait for caller to fully join before speaking (prevents double-voice bug)
        await _asyncio.sleep(1.2)

        greeting = self._build_greeting()
        self.session.say(greeting)
        print(f"[VOICEIQ] greeting dispatched — lang={self._lang_pref} voice={self._voice_pref}", flush=True)

    def _build_greeting(self) -> str:
        name = self._agent_name
        biz  = self.business['name']
        is_male = self._voice_pref == "male"

        if self._lang_pref == "english":
            action = "help you"
            return f"Hello! I'm {name}, the AI receptionist for {biz}. How can I {action} today?"

        # Urdu and both → Arabic script so ur-PK TTS pronounces it correctly
        verb = "سکتا" if is_male else "سکتی"
        return (
            f"السلام علیکم! میں {name} ہوں، {biz} کی طرف سے۔ "
            f"آپ کی کیا مدد کر {verb} ہوں؟"
        )

    async def on_user_turn_completed(self, turn_ctx, new_message):
        content = new_message.content
        user_text = content if isinstance(content, str) else str(content)
        self._drain_agent_responses()
        self.transcript.append({"role": "user", "text": user_text})

        rag_context = await retrieve_context(
            query=user_text,
            business_id=self.business.get("id", "default"),
        )

        if rag_context:
            new_message.content = (
                f"{user_text}\n\n[RELEVANT INFO FROM BUSINESS DOCS]\n{rag_context}"
            )

    @function_tool
    async def book_appointment(
        self,
        caller_name: Annotated[str, "Full name of the caller"],
        caller_phone: Annotated[str, "Caller's phone number in Pakistani format (e.g. 0300-1234567)"],
        preferred_time: Annotated[str, "Preferred appointment time or date as stated by the caller"],
    ) -> str:
        """Book an appointment and save it to the system. Call this once you have the caller's name, phone number, and preferred time."""
        from agent.tools import book_appointment as _book
        return await _book(
            caller_name=caller_name,
            caller_phone=caller_phone,
            preferred_time=preferred_time,
            business_id=self.business["id"],
        )

    @function_tool
    async def log_lead(
        self,
        caller_name: Annotated[str, "Name of the caller"],
        interest: Annotated[str, "Brief description of what the caller is interested in"],
    ) -> str:
        """Log a lead when a caller shows interest but does not book an appointment."""
        from agent.tools import log_lead as _log
        return await _log(
            caller_name=caller_name,
            interest=interest,
            business_id=self.business["id"],
        )

    @function_tool
    async def transfer_to_human(
        self,
        reason: Annotated[str, "Reason the caller needs a human agent"],
    ) -> str:
        """Transfer the call to a human agent when the caller requests it or the issue is too complex to resolve."""
        from agent.tools import transfer_call
        return await transfer_call(reason=reason)
