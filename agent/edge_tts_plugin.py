"""
EdgeTTS plugin for LiveKit Agents — free Microsoft Neural TTS, no API key needed.
Pushes WAV bytes matching the same path as livekit-plugins-groq (mime_type="audio/wav").
"""
import io
import wave

import edge_tts
import miniaudio
from livekit.agents import tts, utils, APIConnectOptions, DEFAULT_API_CONNECT_OPTIONS

SAMPLE_RATE = 24000
NUM_CHANNELS = 1

_RATE  = "+10%"
_PITCH = "+0Hz"


def _mp3_to_wav(mp3_bytes: bytes) -> bytes:
    """Decode MP3 → 16-bit mono PCM at SAMPLE_RATE, then pack into a WAV container."""
    decoded = miniaudio.decode(
        mp3_bytes,
        output_format=miniaudio.SampleFormat.SIGNED16,
        nchannels=NUM_CHANNELS,
        sample_rate=SAMPLE_RATE,
    )
    pcm = bytes(decoded.samples)
    buf = io.BytesIO()
    with wave.open(buf, "wb") as wf:
        wf.setnchannels(NUM_CHANNELS)
        wf.setsampwidth(2)          # 16-bit = 2 bytes per sample
        wf.setframerate(SAMPLE_RATE)
        wf.writeframes(pcm)
    return buf.getvalue()


class EdgeTTS(tts.TTS):
    def __init__(self, voice: str = "ur-PK-UzmaNeural"):
        super().__init__(
            capabilities=tts.TTSCapabilities(streaming=False),
            sample_rate=SAMPLE_RATE,
            num_channels=NUM_CHANNELS,
        )
        self._voice = voice

    def synthesize(
        self,
        text: str,
        *,
        conn_options: APIConnectOptions = DEFAULT_API_CONNECT_OPTIONS,
    ) -> "EdgeTTSStream":
        return EdgeTTSStream(
            tts=self, input_text=text, conn_options=conn_options, voice=self._voice
        )

    def update_options(self, *, voice: str | None = None) -> None:
        if voice:
            self._voice = voice


class EdgeTTSStream(tts.ChunkedStream):
    def __init__(
        self,
        *,
        tts: EdgeTTS,
        input_text: str,
        conn_options: APIConnectOptions,
        voice: str,
    ):
        super().__init__(tts=tts, input_text=input_text, conn_options=conn_options)
        self._voice = voice

    async def _run(self, output_emitter: tts.AudioEmitter) -> None:
        communicate = edge_tts.Communicate(
            self._input_text,
            self._voice,
            rate=_RATE,
            pitch=_PITCH,
        )
        mp3_data = b""
        async for chunk in communicate.stream():
            if chunk["type"] == "audio":
                mp3_data += chunk["data"]

        if not mp3_data:
            return

        wav_data = _mp3_to_wav(mp3_data)

        output_emitter.initialize(
            request_id=utils.shortuuid(),
            sample_rate=SAMPLE_RATE,
            num_channels=NUM_CHANNELS,
            mime_type="audio/wav",
        )
        output_emitter.push(wav_data)
        output_emitter.flush()
