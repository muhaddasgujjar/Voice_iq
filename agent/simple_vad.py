"""
Lightweight energy-based VAD — no PyTorch, no inference subprocess.
Uses RMS amplitude detection with configurable thresholds.
"""
import asyncio
import math
import time
import struct
from typing import List

from livekit import rtc
from livekit.agents import vad
from livekit.agents.vad import VADCapabilities, VADEvent, VADEventType


def _rms(frame: rtc.AudioFrame) -> float:
    """RMS energy of a 16-bit PCM audio frame, normalised 0-1."""
    data = bytes(frame.data)
    n = len(data) // 2
    if n == 0:
        return 0.0
    sq_sum = sum(s * s for s in struct.unpack_from(f"<{n}h", data))
    return math.sqrt(sq_sum / n) / 32768.0


class _EnergyStream(vad.VADStream):
    def __init__(self, parent: "EnergyVAD") -> None:
        super().__init__(parent)
        self._ev = parent

    async def _main_task(self) -> None:
        is_speaking = False
        speech_frames: List[rtc.AudioFrame] = []
        speech_dur = 0.0
        silence_dur = 0.0
        samples_idx = 0

        async for item in self._input_ch:
            if isinstance(item, vad.VADStream._FlushSentinel):
                if is_speaking and speech_frames:
                    self._emit_end(samples_idx, speech_dur, silence_dur, speech_frames)
                    is_speaking = False
                    speech_frames = []
                    speech_dur = silence_dur = 0.0
                continue

            frame = item
            samples_idx += frame.samples_per_channel
            duration = frame.samples_per_channel / frame.sample_rate

            energy = _rms(frame)
            loud = energy >= self._ev.threshold

            # always emit INFERENCE_DONE for the metrics monitor
            self._event_ch.send_nowait(VADEvent(
                type=VADEventType.INFERENCE_DONE,
                samples_index=samples_idx,
                timestamp=time.time(),
                speech_duration=speech_dur,
                silence_duration=silence_dur,
                probability=energy,
                speaking=is_speaking,
                raw_accumulated_silence=silence_dur,
                raw_accumulated_speech=speech_dur,
            ))

            if loud:
                silence_dur = 0.0
                speech_dur += duration
                speech_frames.append(frame)
                if not is_speaking and speech_dur >= self._ev.min_speech_duration:
                    is_speaking = True
                    self._event_ch.send_nowait(VADEvent(
                        type=VADEventType.START_OF_SPEECH,
                        samples_index=samples_idx,
                        timestamp=time.time(),
                        speech_duration=speech_dur,
                        silence_duration=0.0,
                        frames=list(speech_frames),
                        probability=energy,
                        speaking=True,
                        raw_accumulated_speech=speech_dur,
                    ))
            else:
                silence_dur += duration
                if is_speaking:
                    speech_frames.append(frame)
                    if silence_dur >= self._ev.min_silence_duration:
                        self._emit_end(samples_idx, speech_dur, silence_dur, speech_frames)
                        is_speaking = False
                        speech_frames = []
                        speech_dur = silence_dur = 0.0
                else:
                    speech_dur = 0.0
                    speech_frames = []

    def _emit_end(self, idx, speech_dur, silence_dur, frames):
        self._event_ch.send_nowait(VADEvent(
            type=VADEventType.END_OF_SPEECH,
            samples_index=idx,
            timestamp=time.time(),
            speech_duration=speech_dur,
            silence_duration=silence_dur,
            frames=list(frames),
            speaking=False,
            raw_accumulated_silence=silence_dur,
            raw_accumulated_speech=speech_dur,
        ))


class EnergyVAD(vad.VAD):
    """
    Simple amplitude-threshold VAD.

    threshold           — RMS fraction (0–1) to classify as speech (default 0.02 ≈ quiet speech)
    min_speech_duration — seconds of above-threshold audio before START_OF_SPEECH
    min_silence_duration — seconds of below-threshold audio before END_OF_SPEECH
    """

    def __init__(
        self,
        *,
        threshold: float = 0.015,
        min_speech_duration: float = 0.05,
        min_silence_duration: float = 0.6,
        update_interval: float = 0.032,
    ) -> None:
        super().__init__(capabilities=VADCapabilities(update_interval=update_interval))
        self.threshold = threshold
        self.min_speech_duration = min_speech_duration
        self.min_silence_duration = min_silence_duration

    @property
    def model(self) -> str:
        return "energy-vad"

    @property
    def provider(self) -> str:
        return "voiceiq"

    def stream(self) -> _EnergyStream:
        return _EnergyStream(self)
