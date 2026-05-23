import { useState, useRef, useEffect } from 'react'
import QRCode from 'qrcode'
import Link from 'next/link'
import Head from 'next/head'
import { useTheme } from '../lib/theme'
import Navbar from '../components/Navbar'
import BackButton from '../components/BackButton'

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

type Step = 1 | 2 | 3

type FormData = {
  name: string; businessType: string; city: string
  ownerName: string; ownerPhone: string; ownerEmail: string
  agentName: string; language: string; context: string
}

const INITIAL: FormData = {
  name: '', businessType: 'clinic', city: 'Lahore',
  ownerName: '', ownerPhone: '', ownerEmail: '',
  agentName: 'Sara', language: 'both', context: '',
}

const STEP_LABELS = ['Your Business', 'Train Sara', 'Go Live'] as const

const STEP_HINTS = [
  'Tell us about your business so Sara knows who she works for.',
  "Give Sara the knowledge she needs to answer your customers' questions.",
  'Your AI receptionist is ready. Share the link and start taking calls.',
]

export default function Setup() {
  const { P, isDark } = useTheme()
  const [step, setStep] = useState<Step>(1)
  const [form, setForm] = useState<FormData>(INITIAL)
  const [businessId, setBusinessId] = useState('')
  const [uploading, setUploading] = useState(false)
  const [uploadStatus, setUploadStatus] = useState('')
  const [creating, setCreating] = useState(false)
  const [copied, setCopied] = useState(false)
  const [qrDataUrl, setQrDataUrl] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (step === 3 && businessId && !qrDataUrl) {
      const url = `${typeof window !== 'undefined' ? window.location.origin : ''}/call/${businessId}`
      QRCode.toDataURL(url, {
        width: 220, margin: 2,
        color: { dark: '#065F46', light: '#FFFFFF' },
      }).then(setQrDataUrl).catch(() => {})
    }
  }, [step, businessId])

  const set = (k: keyof FormData) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
      setForm(f => ({ ...f, [k]: e.target.value }))

  const handleUploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !businessId) return
    setUploading(true)
    setUploadStatus('Indexing your document...')
    const body = new FormData()
    body.append('file', file)
    try {
      const res = await fetch(`${API_URL}/api/business/${businessId}/upload`, { method: 'POST', body })
      const data = await res.json()
      setUploadStatus(`Ready! ${data.chunks_indexed} answers indexed.`)
    } catch {
      setUploadStatus('Upload failed. Please try again.')
    }
    setUploading(false)
  }

  const handleCreate = async () => {
    setCreating(true)
    try {
      const res = await fetch(`${API_URL}/api/business/create`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name,
          owner_name: form.ownerName,
          owner_email: form.ownerEmail,
          agent_name: form.agentName,
          language: form.language,
          context: form.context,
        }),
      })
      const data = await res.json()
      setBusinessId(data.business_id)
      setStep(3)
    } catch {
      alert('Failed to create business. Make sure the API is running.')
    }
    setCreating(false)
  }

  const callLink = `${typeof window !== 'undefined' ? window.location.origin : ''}/call/${businessId}`
  const waLink   = `https://wa.me/?text=${encodeURIComponent(`Try our AI receptionist (answers in Urdu + English): ${callLink}`)}`

  const copyLink = () => {
    navigator.clipboard.writeText(callLink)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const step1Ready = Boolean(form.name && form.ownerName && form.ownerPhone)

  const inputSt: React.CSSProperties = {
    width: '100%', padding: '12px 14px',
    border: `1.5px solid ${P.surfaceBorder}`, borderRadius: 10,
    fontSize: 15, outline: 'none', background: P.surface,
    color: P.text, fontFamily: 'inherit', transition: 'border-color .2s',
  }

  const labelSt: React.CSSProperties = {
    display: 'block', marginBottom: 6, fontWeight: 600, fontSize: 13, color: P.emeraldDeep,
  }

  return (
    <div style={{ transition: 'background .3s' }}>
      <Head><title>Setup – VoiceIQ</title></Head>
      <Navbar />
      <div style={{
        minHeight: '100vh',
        background: isDark
          ? `radial-gradient(ellipse 80% 60% at 50% 0%, #022C22 0%, #0D1117 55%)`
          : `radial-gradient(ellipse 80% 60% at 50% 0%, ${P.mint} 0%, ${P.cream} 55%)`,
        display: 'flex', flexDirection: 'column', alignItems: 'center',
        padding: '100px 16px 80px', transition: 'background .3s',
      }}>
        <BackButton />

        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: 36 }}>
          <h1 style={{ fontSize: 28, fontWeight: 800, marginBottom: 6, color: P.emeraldDeep }}>
            Set Up Your AI Receptionist
          </h1>
          <p style={{ color: P.gray, fontSize: 15 }}>{STEP_HINTS[step - 1]}</p>
        </div>

        <div style={{ width: '100%', maxWidth: 540 }}>
          {/* Step indicators */}
          <div style={{ display: 'flex', gap: 0, marginBottom: 32 }}>
            {STEP_LABELS.map((label, i) => {
              const n = (i + 1) as Step
              const active = step === n
              const done   = step > n
              return (
                <div key={label} style={{ flex: 1, textAlign: 'center' }}>
                  <div style={{
                    height: 4,
                    background: done ? P.emeraldDk : active ? P.emerald : P.surfaceBorder,
                    marginBottom: 8, borderRadius: 2, transition: 'background .3s',
                  }} />
                  <span style={{ fontSize: 12, fontWeight: 600, color: active ? P.emeraldDeep : done ? P.emeraldDk : P.gray }}>
                    {done ? '✓ ' : `${n}. `}{label}
                  </span>
                </div>
              )
            })}
          </div>

          <div style={{
            background: P.surface, borderRadius: 20, padding: '36px 32px',
            boxShadow: isDark
              ? '0 8px 40px rgba(0,0,0,0.4), 0 0 0 1px rgba(16,185,129,0.08)'
              : '0 8px 40px rgba(16,185,129,0.10)',
            border: `1px solid ${P.surfaceBorder}`,
            transition: 'background .3s',
          }}>

            {/* ── STEP 1: Your Business ── */}
            {step === 1 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                <div>
                  <h2 style={{ fontSize: 20, fontWeight: 800, color: P.emeraldDeep, marginBottom: 4 }}>Your Business</h2>
                  <p style={{ color: P.gray, fontSize: 14 }}>This is how Sara will introduce herself on every call.</p>
                </div>

                <div>
                  <label style={labelSt}>Business Name *</label>
                  <input style={inputSt} value={form.name} onChange={set('name')} placeholder="City Dental Clinic" />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                  <div>
                    <label style={labelSt}>Business Type</label>
                    <select style={inputSt} value={form.businessType} onChange={set('businessType')}>
                      <option value="clinic">Clinic / Hospital</option>
                      <option value="salon">Salon / Spa</option>
                      <option value="real-estate">Real Estate</option>
                      <option value="restaurant">Restaurant / Cafe</option>
                      <option value="coaching">Coaching Center</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label style={labelSt}>City</label>
                    <select style={inputSt} value={form.city} onChange={set('city')}>
                      {['Lahore', 'Karachi', 'Islamabad', 'Rawalpindi', 'Faisalabad', 'Other'].map(c => <option key={c}>{c}</option>)}
                    </select>
                  </div>
                </div>

                <div>
                  <label style={labelSt}>Your Name *</label>
                  <input style={inputSt} value={form.ownerName} onChange={set('ownerName')} placeholder="Muhammad Ali" />
                </div>

                <div>
                  <label style={labelSt}>WhatsApp / Mobile *</label>
                  <input
                    style={inputSt}
                    type="tel"
                    value={form.ownerPhone}
                    onChange={set('ownerPhone')}
                    placeholder="0300-1234567"
                  />
                  <p style={{ fontSize: 12, color: P.gray, marginTop: 4 }}>
                    Muhaddas will use this to help you with call forwarding setup.
                  </p>
                </div>

                <div>
                  <label style={labelSt}>Email (optional)</label>
                  <input style={inputSt} type="email" value={form.ownerEmail} onChange={set('ownerEmail')} placeholder="you@example.com" />
                </div>

                <button
                  disabled={!step1Ready}
                  onClick={() => setStep(2)}
                  style={{
                    padding: '14px', border: 'none', borderRadius: 10,
                    fontSize: 15, fontWeight: 700, cursor: step1Ready ? 'pointer' : 'not-allowed',
                    background: step1Ready ? P.emerald : P.surfaceBorder,
                    color: step1Ready ? '#fff' : P.gray,
                    marginTop: 4, transition: 'background .2s',
                  }}
                >
                  Next: Train Sara →
                </button>
              </div>
            )}

            {/* ── STEP 2: Train Sara ── */}
            {step === 2 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <h2 style={{ fontSize: 20, fontWeight: 800, color: P.emeraldDeep, marginBottom: 4 }}>Train Sara</h2>
                    <p style={{ color: P.gray, fontSize: 14 }}>Sara only answers from what you give her — she never guesses.</p>
                  </div>
                  <button onClick={() => setStep(1)} style={{ color: P.gray, background: 'none', border: 'none', cursor: 'pointer', fontSize: 13 }}>← Back</button>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                  <div>
                    <label style={labelSt}>Agent Name</label>
                    <input style={inputSt} value={form.agentName} onChange={set('agentName')} placeholder="Sara" />
                    <p style={{ fontSize: 12, color: P.gray, marginTop: 4 }}>What Sara calls herself on calls.</p>
                  </div>
                  <div>
                    <label style={labelSt}>Call Language</label>
                    <select style={inputSt} value={form.language} onChange={set('language')}>
                      <option value="both">Urdu + English (Recommended)</option>
                      <option value="urdu">Urdu Only</option>
                      <option value="english">English Only</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label style={labelSt}>Business Info — FAQs, Services, Timings, Prices</label>
                  <textarea
                    style={{ ...inputSt, minHeight: 160, resize: 'vertical' }}
                    value={form.context}
                    onChange={set('context')}
                    placeholder={`City Dental Clinic — Gulberg III, Lahore.\nServices: Cleaning Rs. 2,000 · Root canal Rs. 8,000 · Braces Rs. 40,000\nTimings: Mon–Sat 9am–8pm · Sunday closed\nDoctor: Dr. Ahmed (FCPS)\nTo book: Ask for patient name, phone, and preferred time.`}
                  />
                  <p style={{ fontSize: 12, color: P.gray, marginTop: 4 }}>
                    Paste your FAQ, price list, or service menu. The more detail you add, the better Sara answers.
                  </p>
                </div>

                <div>
                  <label style={labelSt}>Or upload a document (PDF, DOCX, TXT)</label>
                  <div style={{
                    border: `2px dashed ${P.mint}`, borderRadius: 12,
                    padding: '24px', textAlign: 'center', background: P.mintLt,
                  }}>
                    <input ref={fileRef} type="file" accept=".pdf,.docx,.txt" onChange={handleUploadFile} style={{ display: 'none' }} />
                    {uploadStatus ? (
                      <p style={{ color: uploadStatus.includes('Ready') ? P.emeraldDk : P.gray, fontWeight: 600 }}>{uploadStatus}</p>
                    ) : (
                      <>
                        <p style={{ color: P.gray, marginBottom: 12, fontSize: 14 }}>Upload your menu, FAQ sheet, or service brochure</p>
                        <button
                          onClick={() => fileRef.current?.click()}
                          style={{ background: P.surface, color: P.emeraldDeep, border: `1.5px solid ${P.mint}`, borderRadius: 8, padding: '8px 20px', cursor: 'pointer', fontSize: 14, fontWeight: 600 }}
                        >
                          Choose File
                        </button>
                      </>
                    )}
                    {uploading && <p style={{ color: P.emeraldDk, marginTop: 8, fontSize: 13 }}>Indexing your document...</p>}
                  </div>
                </div>

                <button
                  onClick={handleCreate}
                  disabled={creating}
                  style={{
                    padding: '14px', background: P.emerald, color: '#fff',
                    border: 'none', borderRadius: 10, fontSize: 15, fontWeight: 700,
                    cursor: 'pointer', marginTop: 4, opacity: creating ? 0.7 : 1, transition: 'opacity .2s',
                  }}
                >
                  {creating ? 'Creating Sara...' : 'Launch My Agent →'}
                </button>
              </div>
            )}

            {/* ── STEP 3: Go Live ── */}
            {step === 3 && (
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: 64, marginBottom: 16 }}>🎉</div>
                <h2 style={{ fontSize: 24, fontWeight: 800, marginBottom: 8, color: P.emeraldDeep }}>Sara is Live!</h2>
                <p style={{ color: P.gray, marginBottom: 8, lineHeight: 1.6, fontSize: 15 }}>
                  Share this link with your customers. They call Sara directly from any browser — no app needed.
                </p>
                <p style={{ color: P.gray, fontSize: 13, marginBottom: 28, lineHeight: 1.5 }}>
                  To route your actual phone number to Sara, message Muhaddas on WhatsApp — he'll walk you through call forwarding in 2 minutes.
                </p>

                <div style={{
                  background: P.mintLt, border: `1.5px solid ${P.mint}`, borderRadius: 12,
                  padding: '14px 16px', marginBottom: 20, wordBreak: 'break-all',
                  fontSize: 14, color: P.emeraldDeep, fontFamily: 'monospace',
                }}>
                  {callLink}
                </div>

                {/* QR Code */}
                {qrDataUrl && (
                  <div style={{
                    display: 'inline-block', background: '#fff',
                    border: `1.5px solid ${P.mint}`, borderRadius: 16,
                    padding: '16px', marginBottom: 20,
                  }}>
                    <img src={qrDataUrl} alt="QR code for agent link" width={160} height={160} style={{ display: 'block', borderRadius: 8 }} />
                    <p style={{ fontSize: 12, color: P.gray, marginTop: 8, textAlign: 'center', fontWeight: 600 }}>
                      Scan to call {form.agentName}
                    </p>
                    <a
                      href={qrDataUrl}
                      download={`${businessId}-qr.png`}
                      style={{
                        display: 'block', marginTop: 8, textAlign: 'center',
                        fontSize: 13, color: P.emeraldDk, fontWeight: 700,
                        textDecoration: 'none',
                      }}
                    >
                      Download QR →
                    </a>
                  </div>
                )}

                <div style={{ display: 'flex', gap: 10, justifyContent: 'center', marginBottom: 24, flexWrap: 'wrap' }}>
                  <button onClick={copyLink} style={{
                    padding: '11px 24px', background: copied ? P.emeraldDk : P.emerald,
                    color: '#fff', border: 'none', borderRadius: 8, fontSize: 14, fontWeight: 600, cursor: 'pointer', transition: 'background .2s',
                  }}>
                    {copied ? '✓ Copied!' : 'Copy Link'}
                  </button>
                  <a href={waLink} target="_blank" rel="noreferrer" style={{
                    padding: '11px 24px', background: '#25D366', color: '#fff',
                    borderRadius: 8, fontSize: 14, fontWeight: 600,
                    display: 'inline-flex', alignItems: 'center', gap: 6,
                  }}>💬 Share on WhatsApp</a>
                  <Link href={`/call/${businessId}`} target="_blank" style={{
                    padding: '11px 24px', background: P.mintLt,
                    color: P.emeraldDeep, border: `1.5px solid ${P.mint}`,
                    borderRadius: 8, fontSize: 14, fontWeight: 600,
                  }}>
                    Test Sara
                  </Link>
                </div>

                {/* Forwarding CTA */}
                <div style={{
                  background: isDark ? '#1F2937' : '#F0FDF4',
                  border: `1px solid ${P.mint}`, borderRadius: 14, padding: '20px 22px',
                  marginBottom: 20, textAlign: 'left',
                }}>
                  <p style={{ fontWeight: 700, color: P.emeraldDeep, marginBottom: 6, fontSize: 14 }}>
                    Next step: Route your real phone number to Sara
                  </p>
                  <p style={{ color: P.gray, fontSize: 13, lineHeight: 1.6, marginBottom: 12 }}>
                    Forward your Zong / Jazz / Telenor / Ufone calls to Sara using a simple USSD code.
                    Muhaddas will send you the exact code for your carrier — takes 2 minutes.
                  </p>
                  <a
                    href={`https://wa.me/923001234567?text=Hi%20Muhaddas%2C%20my%20business%20is%20${encodeURIComponent(form.name)}%20and%20I%20need%20help%20setting%20up%20call%20forwarding.`}
                    target="_blank" rel="noreferrer"
                    style={{
                      display: 'inline-flex', alignItems: 'center', gap: 8,
                      background: '#25D366', color: '#fff',
                      borderRadius: 8, padding: '10px 18px', fontWeight: 700, fontSize: 14,
                    }}
                  >
                    💬 Get Forwarding Help on WhatsApp
                  </a>
                </div>

                <div style={{ borderTop: `1px solid ${P.surfaceBorder}`, paddingTop: 20 }}>
                  <p style={{ color: P.gray, fontSize: 13, marginBottom: 12 }}>
                    Agent: <strong style={{ color: P.emeraldDeep }}>{form.agentName}</strong> ·
                    Language: <strong style={{ color: P.emeraldDeep }}>{form.language}</strong> ·
                    ID: <code style={{ background: P.mintLt, padding: '2px 6px', borderRadius: 4, color: P.emeraldDeep }}>{businessId}</code>
                  </p>
                  <Link href={`/dashboard?biz=${businessId}`} style={{ color: P.emeraldDk, fontSize: 14, fontWeight: 700 }}>
                    View Dashboard →
                  </Link>
                </div>
              </div>
            )}
          </div>

          <p style={{ textAlign: 'center', color: P.gray, fontSize: 13, marginTop: 24 }}>
            No credit card required · Free to start · Cancel anytime
          </p>
        </div>
      </div>
    </div>
  )
}
