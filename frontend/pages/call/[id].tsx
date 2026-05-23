import { useState, useEffect, useCallback, useRef } from 'react'
import { useRouter } from 'next/router'
import Link from 'next/link'
import Head from 'next/head'
import Logo from '../../components/Logo'
import { useAuth } from '../../lib/auth'
import {
  LiveKitRoom,
  useVoiceAssistant,
  BarVisualizer,
  VoiceAssistantControlBar,
  RoomAudioRenderer,
} from '@livekit/components-react'
import ElectricCanvas from '../../components/ElectricCanvas'
import { useTheme } from '../../lib/theme'
import QRCode from 'qrcode'

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

type CallState = 'idle' | 'miccheck' | 'connecting' | 'connected' | 'ended' | 'error'

const SAMPLE_PHRASES = [
  { ur: 'Mujhe information chahiye', en: 'I need some information' },
  { ur: 'Aapke timings kya hain?', en: 'What are your business hours?' },
  { ur: 'Main baat karna chahta hoon', en: 'I want to speak with someone' },
  { ur: 'Aapke charges kya hain?', en: 'What are your charges?' },
  { ur: 'Koi available hai abhi?', en: 'Is anyone available right now?' },
]

const TIPS = [
  '💡 Speak naturally — the AI agent understands Urdu, English, and code-switching',
  '🎙️ State your query right after the greeting',
  '📅 The agent can book appointments — just say the date and time you prefer',
  '🔇 Find a quiet spot for the best call experience',
  '✋ You can ask the agent to repeat anything by saying "dobara batao"',
]

function MicWave({ active }: { active: boolean }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 3, height: 28 }}>
      {[0.4, 0.7, 1, 0.7, 0.4, 0.9, 0.6].map((h, i) => (
        <div
          key={i}
          style={{
            width: 4, borderRadius: 2, background: '#10B981',
            height: active ? `${h * 28}px` : '6px',
            transition: 'height .4s ease',
            animation: active ? `pulse ${0.6 + i * 0.1}s ease-in-out infinite alternate` : 'none',
          }}
        />
      ))}
    </div>
  )
}

function ActiveCall({ agentName, P }: { agentName: string; P: ReturnType<typeof useTheme>['P'] }) {
  const { state, audioTrack } = useVoiceAssistant()
  const isSpeaking = state === 'speaking'
  const isListening = state === 'listening'
  const isThinking  = state === 'thinking'

  const stateLabel: Record<string, string> = {
    disconnected: 'Disconnected', connecting: 'Connecting...',
    initializing: 'Starting...', listening: '🎧 Listening to you...',
    thinking: '🤔 Thinking...', speaking: `🗣️ ${agentName} is speaking...`,
  }

  return (
    <div style={{ textAlign: 'center' }}>
      {/* Live badge */}
      <div style={{
        display: 'inline-flex', alignItems: 'center', gap: 6,
        background: isSpeaking ? '#10B981' : P.surfaceBorder,
        color: isSpeaking ? '#fff' : P.emeraldDk,
        borderRadius: 20, padding: '4px 12px', fontSize: 12, fontWeight: 700,
        marginBottom: 20, transition: 'all .3s',
      }}>
        <span style={{
          width: 7, height: 7, borderRadius: '50%',
          background: isSpeaking ? '#fff' : '#10B981',
          display: 'inline-block',
          animation: 'pulse 1.2s ease-in-out infinite',
        }} />
        LIVE CALL
      </div>

      {/* Agent avatar */}
      <div style={{
        width: 120, height: 120, borderRadius: '50%',
        background: isSpeaking
          ? `linear-gradient(135deg, #10B981, #065F46)`
          : isListening
          ? `linear-gradient(135deg, #059669, #10B981)`
          : P.surface,
        border: `3px solid ${isSpeaking ? '#10B981' : isListening ? '#059669' : P.surfaceBorder}`,
        margin: '0 auto 16px',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 48,
        boxShadow: isSpeaking
          ? '0 0 0 16px rgba(16,185,129,0.12), 0 0 0 32px rgba(16,185,129,0.05)'
          : '0 0 0 10px rgba(16,185,129,0.06)',
        animation: isSpeaking ? 'pulse 1.4s ease-in-out infinite' : 'none',
        transition: 'all .5s',
      }}>
        🤖
      </div>

      <p style={{ color: P.textMuted, fontSize: 15, marginBottom: 20, fontWeight: 500, minHeight: 24 }}>
        {stateLabel[state] ?? 'Connected'}
      </p>

      {/* Mic wave for listening state */}
      <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 16 }}>
        <MicWave active={isListening || isSpeaking} />
      </div>

      {audioTrack && (
        <BarVisualizer state={state} trackRef={audioTrack} style={{ height: 52, marginBottom: 20 }} />
      )}

      <VoiceAssistantControlBar />

      {isThinking && (
        <p style={{ color: P.textMuted, fontSize: 12, marginTop: 12 }}>
          {agentName} is formulating a response...
        </p>
      )}
    </div>
  )
}

function ConnectingSteps({ agentName, P }: { agentName: string; P: ReturnType<typeof useTheme>['P'] }) {
  const [step, setStep] = useState(0)
  const [tipIdx, setTipIdx] = useState(0)

  const steps = [
    'Getting your session...',
    `Waking up ${agentName}...`,
    'Checking microphone...',
    'Almost ready...',
  ]

  useEffect(() => {
    const t1 = setTimeout(() => setStep(1), 600)
    const t2 = setTimeout(() => setStep(2), 1400)
    const t3 = setTimeout(() => setStep(3), 2000)
    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3) }
  }, [])

  useEffect(() => {
    const id = setInterval(() => setTipIdx(i => (i + 1) % TIPS.length), 3000)
    return () => clearInterval(id)
  }, [])

  return (
    <div>
      {/* Steps */}
      <div style={{ marginBottom: 28, display: 'flex', flexDirection: 'column', gap: 12 }}>
        {steps.map((label, i) => (
          <div key={label} style={{
            display: 'flex', alignItems: 'center', gap: 12,
            opacity: i <= step ? 1 : 0.35,
            transition: `opacity .4s ${i * 0.15}s`,
          }}>
            <div style={{
              width: 24, height: 24, borderRadius: '50%', flexShrink: 0,
              background: i < step ? '#10B981' : i === step ? 'transparent' : P.surfaceBorder,
              border: i === step ? '2px solid #10B981' : 'none',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 13,
            }}>
              {i < step ? '✓' : i === step ? (
                <div style={{
                  width: 10, height: 10, borderRadius: '50%',
                  background: '#10B981', animation: 'pulse 0.8s ease-in-out infinite',
                }} />
              ) : null}
            </div>
            <span style={{
              fontSize: 14, fontWeight: i <= step ? 600 : 400,
              color: i < step ? '#10B981' : i === step ? P.text : P.textMuted,
            }}>
              {label}
            </span>
          </div>
        ))}
      </div>

      {/* Rotating tip */}
      <div style={{
        background: P.surface, border: `1px solid ${P.surfaceBorder}`,
        borderRadius: 12, padding: '12px 16px',
        fontSize: 13, color: P.textMuted, lineHeight: 1.6,
        transition: 'opacity .4s',
      }}>
        {TIPS[tipIdx]}
      </div>
    </div>
  )
}

function PhraseCarousel({ P }: { P: ReturnType<typeof useTheme>['P'] }) {
  const [idx, setIdx] = useState(0)

  useEffect(() => {
    const id = setInterval(() => setIdx(i => (i + 1) % SAMPLE_PHRASES.length), 2800)
    return () => clearInterval(id)
  }, [])

  const phrase = SAMPLE_PHRASES[idx]
  return (
    <div style={{
      background: P.surface, border: `1px solid ${P.surfaceBorder}`,
      borderRadius: 12, padding: '14px 16px', marginBottom: 20,
      textAlign: 'left',
    }}>
      <p style={{ fontSize: 11, fontWeight: 700, color: P.emeraldDk, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8 }}>
        Try saying →
      </p>
      <p style={{ fontWeight: 700, fontSize: 15, color: P.text, marginBottom: 4 }}>
        "{phrase.ur}"
      </p>
      <p style={{ fontSize: 12, color: P.textMuted }}>({phrase.en})</p>
      {/* Dots */}
      <div style={{ display: 'flex', gap: 5, marginTop: 12, justifyContent: 'center' }}>
        {SAMPLE_PHRASES.map((_, i) => (
          <div key={i} style={{
            width: i === idx ? 16 : 6, height: 6, borderRadius: 3,
            background: i === idx ? '#10B981' : P.surfaceBorder,
            transition: 'all .3s',
          }} />
        ))}
      </div>
    </div>
  )
}

function MicCheck({ onDone, P }: { onDone: () => void; P: ReturnType<typeof useTheme>['P'] }) {
  const [status, setStatus] = useState<'checking' | 'ok' | 'denied' | 'insecure'>('checking')
  const [errName, setErrName] = useState('')

  const check = useCallback(() => {
    setStatus('checking')
    setErrName('')

    // Secure context required for getUserMedia (HTTPS or localhost)
    if (typeof window !== 'undefined' && !window.isSecureContext) {
      setStatus('insecure')
      return
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setStatus('insecure')
      return
    }

    navigator.mediaDevices.getUserMedia({ audio: true })
      .then(stream => {
        stream.getTracks().forEach(t => t.stop())
        setStatus('ok')
      })
      .catch((err: Error) => {
        setErrName(err.name)
        setStatus('denied')
      })
  }, [])

  useEffect(() => { check() }, [check])

  const btnSt = (color: string): React.CSSProperties => ({
    padding: '11px 22px', background: color, color: '#fff',
    border: 'none', borderRadius: 10, fontWeight: 600, fontSize: 14,
    cursor: 'pointer',
  })

  return (
    <div style={{ textAlign: 'center' }}>
      {status === 'checking' && (
        <>
          <div style={{ fontSize: 48, marginBottom: 16, animation: 'pulse 1.2s ease-in-out infinite' }}>🎙️</div>
          <p style={{ fontWeight: 700, color: P.text, marginBottom: 6 }}>Requesting mic access...</p>
          <p style={{ fontSize: 13, color: P.textMuted }}>A browser prompt should appear — click <strong>Allow</strong>.</p>
        </>
      )}

      {status === 'ok' && (
        <>
          <div style={{ fontSize: 48, marginBottom: 16 }}>✅</div>
          <p style={{ fontWeight: 700, color: '#10B981', marginBottom: 6 }}>Microphone is ready!</p>
          <p style={{ fontSize: 13, color: P.textMuted, marginBottom: 20 }}>You're all set to start your call.</p>
          <button onClick={onDone} style={{
            padding: '13px 32px', background: '#10B981', color: '#fff',
            border: 'none', borderRadius: 12, fontWeight: 700, fontSize: 15,
            cursor: 'pointer', boxShadow: '0 8px 20px rgba(16,185,129,0.35)',
          }}>
            🎙️ Start Call Now
          </button>
        </>
      )}

      {status === 'denied' && (
        <>
          <div style={{ fontSize: 48, marginBottom: 12 }}>🎙️</div>
          <p style={{ fontWeight: 700, color: '#DC2626', marginBottom: 8 }}>Microphone blocked</p>

          {/* Step-by-step fix */}
          <div style={{
            background: P.mintLt, border: `1px solid ${P.mint}`,
            borderRadius: 12, padding: '14px 16px', marginBottom: 16, textAlign: 'left',
          }}>
            <p style={{ fontSize: 13, fontWeight: 700, color: P.emeraldDeep, marginBottom: 10 }}>
              Fix it in 3 steps:
            </p>
            <p style={{ fontSize: 13, color: P.textMuted, lineHeight: 1.9 }}>
              1. Click the <strong style={{ color: P.text }}>🔒 lock</strong> or <strong style={{ color: P.text }}>ℹ️ info</strong> icon in your browser address bar<br />
              2. Find <strong style={{ color: P.text }}>"Microphone"</strong> → change it to <strong style={{ color: '#10B981' }}>"Allow"</strong><br />
              3. Come back here and click <strong style={{ color: P.text }}>"Try Again"</strong>
            </p>
          </div>

          {errName === 'NotAllowedError' && (
            <p style={{ fontSize: 12, color: P.textMuted, marginBottom: 14, lineHeight: 1.6 }}>
              Windows users: also check <strong>Start → Settings → Privacy → Microphone</strong> and ensure browser access is on.
            </p>
          )}

          <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
            <button onClick={check} style={{ ...btnSt('#10B981'), boxShadow: '0 4px 14px rgba(16,185,129,0.35)' }}>
              ↺ Try Again
            </button>
            <button onClick={onDone} style={{
              ...btnSt('transparent'),
              color: P.textMuted, border: `1px solid ${P.surfaceBorder}`,
            }}>
              Continue Anyway
            </button>
          </div>
          <p style={{ fontSize: 11, color: P.textMuted, marginTop: 10 }}>
            "Continue Anyway" lets LiveKit request mic access directly.
          </p>
        </>
      )}

      {status === 'insecure' && (
        <>
          <div style={{ fontSize: 48, marginBottom: 16 }}>🔓</div>
          <p style={{ fontWeight: 700, color: '#DC2626', marginBottom: 6 }}>HTTPS required</p>
          <p style={{ fontSize: 13, color: P.textMuted, marginBottom: 16, lineHeight: 1.6 }}>
            Browser mic access only works on <strong>https://</strong> or <strong>localhost</strong>.<br />
            You're on an insecure connection. Access the app at localhost:3000.
          </p>
          <button onClick={onDone} style={btnSt('#10B981')}>
            Continue Anyway
          </button>
        </>
      )}
    </div>
  )
}

function StarRating({ P, callId }: { P: ReturnType<typeof useTheme>['P']; callId?: number }) {
  const [rating, setRating] = useState(0)
  const [hovered, setHovered] = useState(0)
  const [submitted, setSubmitted] = useState(false)

  const submit = async (n: number) => {
    setRating(n)
    setSubmitted(true)
    if (callId) {
      try {
        await fetch(
          `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'}/api/calls/${callId}/rating`,
          { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ rating: n }) }
        )
      } catch {}
    }
  }

  if (submitted) return (
    <p style={{ color: '#10B981', fontSize: 14, fontWeight: 600 }}>
      ⭐ Thanks for your feedback!
    </p>
  )

  return (
    <div style={{ marginBottom: 20 }}>
      <p style={{ fontSize: 13, color: P.textMuted, marginBottom: 10 }}>How was your experience?</p>
      <div style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
        {[1, 2, 3, 4, 5].map(n => (
          <button
            key={n}
            onClick={() => submit(n)}
            onMouseEnter={() => setHovered(n)}
            onMouseLeave={() => setHovered(0)}
            style={{
              background: 'none', border: 'none', cursor: 'pointer',
              fontSize: 28, padding: '4px',
              transform: n <= (hovered || rating) ? 'scale(1.25)' : 'scale(1)',
              filter: n <= (hovered || rating) ? 'none' : 'grayscale(1) opacity(.4)',
              transition: 'all .15s',
            }}
          >
            ⭐
          </button>
        ))}
      </div>
    </div>
  )
}

export default function CallPage() {
  const router = useRouter()
  const { isDark, P } = useTheme()
  const { user, token: authToken } = useAuth()
  const { id } = router.query as { id?: string }

  const [token, setToken] = useState('')
  const [lkUrl, setLkUrl] = useState('')
  const [callState, setCallState] = useState<CallState>('idle')
  const [businessName, setBusinessName] = useState('VoiceIQ')
  const [agentName, setAgentName] = useState('Sara')
  const [maleAgentName, setMaleAgentName] = useState('Ali')
  const [error, setError] = useState('')
  const [duration, setDuration] = useState(0)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const [lang, setLang] = useState<'both' | 'urdu' | 'english'>('both')
  const [voice, setVoice] = useState<'female' | 'male'>('female')
  const [latestCallId, setLatestCallId] = useState<number | undefined>(undefined)
  const [showQR, setShowQR] = useState(false)
  const [qrDataUrl, setQrDataUrl] = useState('')

  // Reactive name — updates instantly when voice dropdown changes
  const displayName = voice === 'male' ? maleAgentName : agentName

  const handleShowQR = async () => {
    if (!qrDataUrl) {
      const url = typeof window !== 'undefined' ? window.location.href : ''
      try {
        const dataUrl = await QRCode.toDataURL(url, {
          width: 240, margin: 2,
          color: { dark: '#065F46', light: '#FFFFFF' },
        })
        setQrDataUrl(dataUrl)
      } catch {}
    }
    setShowQR(true)
  }

  useEffect(() => {
    if (!id) return
    fetch(`${API_URL}/api/business/${id}`)
      .then(r => r.ok ? r.json() : null)
      .then(data => {
        if (data?.name) setBusinessName(data.name)
        if (data?.agent_name) setAgentName(data.agent_name)
        if (data?.male_agent_name) setMaleAgentName(data.male_agent_name)
      })
      .catch(() => {})
  }, [id])

  useEffect(() => {
    if (callState === 'connected') {
      timerRef.current = setInterval(() => setDuration(d => d + 1), 1000)
    } else {
      if (timerRef.current) clearInterval(timerRef.current)
      setDuration(0)
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current) }
  }, [callState])

  const doConnect = useCallback(async () => {
    if (!id) return
    setCallState('connecting')
    setError('')
    try {
      const res = await fetch(`${API_URL}/api/session?business_id=${id}&lang=${lang}&voice=${voice}`)
      if (!res.ok) throw new Error('Failed to get session token')
      const data = await res.json()
      setToken(data.token)
      setLkUrl(data.url)
      // LiveKitRoom renders immediately with this token — the real 'connected'
      // transition happens via the onConnected callback below, not a fixed timer.
      // This ensures the caller is in the room BEFORE Sara says her greeting
      // (the agent waits 1.2s in on_enter), eliminating the double-speak bug.
    } catch (e: any) {
      setError(e.message || 'Connection failed. Please try again.')
      setCallState('error')
    }
  }, [id, lang, voice])

  const endCall = useCallback(() => {
    setToken('')
    setLkUrl('')
    setCallState('ended')
    // Fetch the most recent call so we can attach a rating (only works when logged in)
    if (id && authToken) {
      setTimeout(async () => {
        try {
          const res = await fetch(`${API_URL}/api/calls?business_id=${id}&limit=1`, {
            headers: { Authorization: `Bearer ${authToken}` },
          })
          if (res.ok) {
            const calls = await res.json()
            if (calls[0]?.id) setLatestCallId(calls[0].id)
          }
        } catch {}
      }, 3000)  // wait for server to save the call first
    }
  }, [id, authToken])

  const durLabel = duration > 0
    ? `${Math.floor(duration / 60)}:${String(duration % 60).padStart(2, '0')}`
    : ''

  const surface: React.CSSProperties = {
    background: P.surface,
    border: `1px solid ${P.surfaceBorder}`,
    borderRadius: 28, padding: '44px 32px',
    width: '100%', maxWidth: 400, textAlign: 'center',
    boxShadow: isDark
      ? '0 24px 64px rgba(0,0,0,0.5), 0 0 0 1px rgba(16,185,129,0.08)'
      : '0 24px 64px rgba(6,95,70,0.10)',
    position: 'relative', zIndex: 1,
    animation: 'fadeInUp .5s ease both',
    transition: 'background .3s',
  }

  return (
    <div style={{
      minHeight: '100vh', position: 'relative',
      background: isDark
        ? `radial-gradient(ellipse 80% 60% at 50% 0%, #022C22 0%, #0D1117 60%)`
        : `radial-gradient(ellipse 80% 60% at 50% 0%, #D1FAE5 0%, #FFFBF0 60%)`,
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      padding: '20px 16px 80px',
      overflow: 'hidden',
    }}>
      <Head><title>Call Demo – VoiceIQ</title></Head>
      {/* Electric canvas in background */}
      <ElectricCanvas isDark={isDark} style={{ zIndex: 0 }} />

      {/* Top nav */}
      <div style={{
        position: 'absolute', top: 0, left: 0, right: 0, zIndex: 2,
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        padding: '16px 24px',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Link
            href={user ? '/dashboard' : '/'}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 5,
              background: 'rgba(255,255,255,0.08)', backdropFilter: 'blur(8px)',
              border: `1px solid ${P.surfaceBorder}`,
              borderRadius: 8, padding: '6px 12px', cursor: 'pointer',
              color: P.textMuted, fontSize: 13, fontWeight: 600, textDecoration: 'none',
              transition: 'all .2s',
            }}
            onMouseEnter={e => { e.currentTarget.style.background = P.mintLt; e.currentTarget.style.color = P.emeraldDeep }}
            onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.08)'; e.currentTarget.style.color = P.textMuted }}
          >
            ← Back
          </Link>
          <Logo size={26} />
        </div>
        {callState === 'connected' && durLabel && (
          <span style={{
            background: '#DC2626', color: '#fff',
            borderRadius: 20, padding: '4px 12px', fontSize: 12, fontWeight: 700,
            display: 'flex', alignItems: 'center', gap: 6,
          }}>
            <span style={{
              width: 7, height: 7, borderRadius: '50%', background: '#fff',
              animation: 'pulse 1s ease-in-out infinite',
            }} />
            {durLabel}
          </span>
        )}
      </div>

      <div style={surface}>
        {/* Business header */}
        <div style={{ marginBottom: 28 }}>
          <div style={{
            width: 60, height: 60, borderRadius: '50%',
            background: `linear-gradient(135deg, #10B981, #065F46)`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 26, margin: '0 auto 14px',
            boxShadow: `0 0 0 8px ${P.mint}`,
          }}>
            🏢
          </div>
          <h1 style={{ fontSize: 19, fontWeight: 800, color: P.text, marginBottom: 4 }}>{businessName}</h1>
          <p style={{ color: P.textMuted, fontSize: 13 }}>
            AI Receptionist ·{' '}
            <span style={{ color: P.emeraldDk, fontWeight: 600 }}>{displayName}</span>
          </p>
        </div>

        {/* ── IDLE ── */}
        {callState === 'idle' && (
          <>
            {/* Animated phone icon with rings */}
            <div style={{ position: 'relative', width: 96, height: 96, margin: '0 auto 24px' }}>
              {[1, 2].map(n => (
                <div key={n} style={{
                  position: 'absolute', inset: 0,
                  borderRadius: '50%',
                  border: `2px solid #10B981`,
                  opacity: 0,
                  animation: `ripple ${1.8}s ease-out ${n * 0.6}s infinite`,
                }} />
              ))}
              <div style={{
                width: 96, height: 96, borderRadius: '50%',
                background: `linear-gradient(135deg, ${P.mintLt}, ${P.mint})`,
                border: `2px solid ${P.emeraldDk}22`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 40, position: 'relative',
              }}>
                📞
              </div>
            </div>

            {/* Language & Voice selectors */}
            <div style={{ display: 'flex', gap: 10, marginBottom: 20 }}>
              <div style={{ flex: 1 }}>
                <label style={{ fontSize: 11, fontWeight: 700, color: P.textMuted, textTransform: 'uppercase', letterSpacing: 0.5, display: 'block', marginBottom: 6 }}>
                  Language
                </label>
                <select
                  value={lang}
                  onChange={e => setLang(e.target.value as any)}
                  style={{
                    width: '100%', padding: '8px 10px', borderRadius: 10,
                    border: `1.5px solid ${P.surfaceBorder}`,
                    background: P.surface, color: P.text,
                    fontSize: 14, fontWeight: 600, cursor: 'pointer', outline: 'none',
                  }}
                >
                  <option value="both">🌐 Urdu + English</option>
                  <option value="urdu">🇵🇰 Urdu Only</option>
                  <option value="english">🇬🇧 English Only</option>
                </select>
              </div>
              <div style={{ flex: 1 }}>
                <label style={{ fontSize: 11, fontWeight: 700, color: P.textMuted, textTransform: 'uppercase', letterSpacing: 0.5, display: 'block', marginBottom: 6 }}>
                  Voice
                </label>
                <select
                  value={voice}
                  onChange={e => setVoice(e.target.value as any)}
                  style={{
                    width: '100%', padding: '8px 10px', borderRadius: 10,
                    border: `1.5px solid ${P.surfaceBorder}`,
                    background: P.surface, color: P.text,
                    fontSize: 14, fontWeight: 600, cursor: 'pointer', outline: 'none',
                  }}
                >
                  <option value="female">👩 Female</option>
                  <option value="male">👨 Male</option>
                </select>
              </div>
            </div>

            {/* Phrase carousel */}
            <PhraseCarousel P={P} />

            {/* Capabilities */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, justifyContent: 'center', marginBottom: 24 }}>
              {['Book Appointments', 'Answer FAQs', 'Urdu + English', '24/7 Available'].map(c => (
                <span key={c} style={{
                  background: P.mintLt, color: P.emeraldDeep,
                  border: `1px solid ${P.mint}`,
                  borderRadius: 20, padding: '4px 12px', fontSize: 12, fontWeight: 600,
                }}>
                  {c}
                </span>
              ))}
            </div>

            {/* Call button */}
            <button
              onClick={() => setCallState('miccheck')}
              style={{
                width: '100%', padding: '15px 0',
                background: '#10B981', color: '#fff',
                border: 'none', borderRadius: 14,
                fontSize: 16, fontWeight: 700, cursor: 'pointer',
                boxShadow: '0 8px 24px rgba(16,185,129,0.4)',
                transition: 'transform .15s, box-shadow .15s',
              }}
              onMouseEnter={e => {
                e.currentTarget.style.transform = 'translateY(-2px)'
                e.currentTarget.style.boxShadow = '0 14px 32px rgba(16,185,129,0.5)'
              }}
              onMouseLeave={e => {
                e.currentTarget.style.transform = 'translateY(0)'
                e.currentTarget.style.boxShadow = '0 8px 24px rgba(16,185,129,0.4)'
              }}
            >
              🎙️ Start Call with {displayName}
            </button>

            {/* QR code share button */}
            <button
              onClick={handleShowQR}
              style={{
                width: '100%', padding: '11px 0', marginTop: 10,
                background: 'transparent', color: P.emeraldDk,
                border: `1.5px solid ${P.mint}`, borderRadius: 14,
                fontSize: 14, fontWeight: 600, cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7,
                transition: 'background .15s',
              }}
              onMouseEnter={e => (e.currentTarget.style.background = P.mintLt)}
              onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/>
                <rect x="3" y="14" width="7" height="7"/>
                <rect x="14" y="14" width="3" height="3"/><rect x="19" y="14" width="2" height="2"/>
                <rect x="14" y="19" width="2" height="2"/><rect x="18" y="19" width="3" height="3"/>
              </svg>
              Share via QR Code
            </button>

            <p style={{ color: P.textMuted, fontSize: 12, marginTop: 10 }}>
              No account needed · Free · Works in browser
            </p>
          </>
        )}

        {/* ── MIC CHECK ── */}
        {callState === 'miccheck' && (
          <MicCheck P={P} onDone={doConnect} />
        )}

        {/* ── CONNECTING + CONNECTED ── LiveKitRoom renders immediately on token
            so the caller joins the room before Sara's 1.2s greeting delay fires.
            onConnected transitions UI from ConnectingSteps → ActiveCall.  */}
        {token && lkUrl && (callState === 'connecting' || callState === 'connected') && (
          <LiveKitRoom
            token={token}
            serverUrl={lkUrl}
            audio={true}
            video={false}
            onConnected={() => setCallState('connected')}
            onDisconnected={endCall}
          >
            <RoomAudioRenderer />
            {callState === 'connected' ? (
              <>
                <ActiveCall agentName={displayName} P={P} />
                <button
                  onClick={endCall}
                  style={{
                    width: '100%', padding: '13px 0', background: '#DC2626',
                    color: '#fff', border: 'none', borderRadius: 10,
                    fontSize: 15, fontWeight: 600, cursor: 'pointer', marginTop: 24,
                  }}
                >
                  📵 End Call
                </button>
              </>
            ) : (
              <ConnectingSteps agentName={displayName} P={P} />
            )}
          </LiveKitRoom>
        )}

        {/* ── ENDED ── */}
        {callState === 'ended' && (
          <>
            <div style={{ fontSize: 56, marginBottom: 12, animation: 'fadeInUp .4s ease' }}>✅</div>
            <p style={{ fontSize: 20, fontWeight: 800, marginBottom: 6, color: P.emeraldDeep }}>
              Call Ended
            </p>
            <p style={{ color: P.textMuted, fontSize: 14, marginBottom: 24, lineHeight: 1.6 }}>
              Shukriya! We hope {displayName} was helpful.
            </p>

            <StarRating P={P} callId={latestCallId} />

            <div style={{
              background: P.mintLt, border: `1.5px solid ${P.mint}`,
              borderRadius: 12, padding: '16px 20px', marginBottom: 20,
              textAlign: 'center',
            }}>
              <p style={{ fontWeight: 700, fontSize: 15, color: P.emeraldDeep, marginBottom: 6 }}>
                Liked what you heard?
              </p>
              <p style={{ color: P.gray, fontSize: 13, marginBottom: 12, lineHeight: 1.5 }}>
                Set up your own AI receptionist in 10 minutes — free.
              </p>
              <Link href="/setup" style={{
                display: 'inline-block', padding: '10px 24px', background: P.emerald, color: '#fff',
                borderRadius: 10, fontWeight: 700, fontSize: 14,
              }}>
                Start Free Setup →
              </Link>
            </div>

            <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
              <button
                onClick={() => setCallState('idle')}
                style={{
                  padding: '11px 24px', background: '#10B981', color: '#fff',
                  border: 'none', borderRadius: 10, fontSize: 14,
                  fontWeight: 600, cursor: 'pointer',
                }}
              >
                Call Again
              </button>
              <button
                onClick={() => navigator.clipboard.writeText(window.location.href)}
                style={{
                  padding: '11px 24px',
                  background: P.surface, color: P.emeraldDeep,
                  border: `1.5px solid ${P.surfaceBorder}`,
                  borderRadius: 10, fontSize: 14, fontWeight: 600, cursor: 'pointer',
                }}
              >
                📤 Share Link
              </button>
            </div>
          </>
        )}

        {/* ── ERROR ── */}
        {callState === 'error' && (
          <>
            <div style={{ fontSize: 52, marginBottom: 16 }}>⚠️</div>
            <p style={{ color: '#DC2626', marginBottom: 12, fontSize: 14, lineHeight: 1.6 }}>{error}</p>
            <p style={{ color: P.textMuted, fontSize: 13, marginBottom: 20, lineHeight: 1.5 }}>
              Something went wrong with the call connection. You can try again or contact us on WhatsApp for help.
            </p>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
              <button
                onClick={() => setCallState('idle')}
                style={{
                  padding: '11px 24px', background: '#10B981', color: '#fff',
                  border: 'none', borderRadius: 10, fontSize: 14,
                  fontWeight: 600, cursor: 'pointer',
                }}
              >
                Try Again
              </button>
              <a
                href="https://wa.me/923001234567?text=Hi%20Muhaddas%2C%20I%20had%20an%20issue%20with%20the%20VoiceIQ%20demo%20call"
                target="_blank" rel="noreferrer"
                style={{
                  padding: '11px 24px', background: '#25D366', color: '#fff',
                  borderRadius: 10, fontSize: 14, fontWeight: 600,
                  display: 'inline-flex', alignItems: 'center', gap: 6,
                }}
              >
                💬 Contact on WhatsApp
              </a>
              <Link
                href="/"
                style={{
                  padding: '11px 24px',
                  background: P.surface, color: P.textMuted,
                  border: `1px solid ${P.surfaceBorder}`,
                  borderRadius: 10, fontSize: 14, fontWeight: 500,
                }}
              >
                Back to Home
              </Link>
            </div>
          </>
        )}
      </div>

      <p style={{ marginTop: 20, color: P.textMuted, fontSize: 12, position: 'relative', zIndex: 1 }}>
        Powered by <strong style={{ color: P.emeraldDeep }}>VoiceIQ</strong> · Pakistan's AI Receptionist
      </p>

      {/* ── QR CODE MODAL ── */}
      {showQR && (
        <div
          onClick={() => setShowQR(false)}
          style={{
            position: 'fixed', inset: 0, zIndex: 200,
            background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(4px)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            padding: 24,
          }}
        >
          <div
            onClick={e => e.stopPropagation()}
            style={{
              background: '#fff', borderRadius: 24, padding: '36px 32px',
              textAlign: 'center', maxWidth: 340, width: '100%',
              boxShadow: '0 32px 80px rgba(0,0,0,0.4)',
              animation: 'fadeInUp .25s ease',
            }}
          >
            {/* Header */}
            <div style={{ marginBottom: 6 }}>
              <p style={{ fontWeight: 800, fontSize: 18, color: '#065F46', marginBottom: 4 }}>
                📲 Scan to Call
              </p>
              <p style={{ fontSize: 13, color: '#6B7280', marginBottom: 20 }}>
                Share this QR code so customers can call {agentName} directly from their phone.
              </p>
            </div>

            {/* QR image */}
            {qrDataUrl ? (
              <div style={{
                display: 'inline-block', padding: 12,
                background: '#fff', borderRadius: 16,
                border: '2px solid #D1FAE5',
                boxShadow: '0 4px 16px rgba(16,185,129,0.15)',
                marginBottom: 20,
              }}>
                <img src={qrDataUrl} alt="QR Code" width={200} height={200} style={{ display: 'block' }} />
              </div>
            ) : (
              <div style={{ width: 200, height: 200, margin: '0 auto 20px', background: '#F3F4F6', borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#9CA3AF' }}>
                Generating...
              </div>
            )}

            {/* URL label */}
            <p style={{ fontSize: 12, color: '#6B7280', marginBottom: 20, wordBreak: 'break-all', fontFamily: 'monospace' }}>
              {typeof window !== 'undefined' ? window.location.href : ''}
            </p>

            {/* Action buttons */}
            <div style={{ display: 'flex', gap: 10 }}>
              {qrDataUrl && (
                <a
                  href={qrDataUrl}
                  download={`voiceiq-${id}-qr.png`}
                  style={{
                    flex: 1, padding: '11px 0', background: '#065F46', color: '#fff',
                    borderRadius: 10, fontSize: 14, fontWeight: 700, textDecoration: 'none',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                  }}
                >
                  ↓ Download
                </a>
              )}
              <button
                onClick={() => setShowQR(false)}
                style={{
                  flex: 1, padding: '11px 0', background: '#F3F4F6', color: '#374151',
                  border: 'none', borderRadius: 10, fontSize: 14, fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
