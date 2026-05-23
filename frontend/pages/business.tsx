import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/router'
import Link from 'next/link'
import Head from 'next/head'
import Navbar from '../components/Navbar'
import BackButton from '../components/BackButton'
import { useTheme } from '../lib/theme'
import { useAuth } from '../lib/auth'

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

type MyBusiness = {
  id: string; name: string; agent_name: string; language: string
  owner_name?: string; owner_email?: string; context?: string
  address?: string; whatsapp?: string; business_hours?: string
}

export default function Business() {
  const router = useRouter()
  const { P, isDark } = useTheme()
  const { user, token, loading: authLoading } = useAuth()

  const [businesses, setBusinesses] = useState<MyBusiness[]>([])
  const [businessId, setBusinessId] = useState('')
  const [bizLoading, setBizLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')
  const [uploading, setUploading] = useState(false)
  const [uploadStatus, setUploadStatus] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  const [form, setForm] = useState({
    name: '', agent_name: 'Sara', language: 'both',
    owner_name: '', owner_email: '', context: '',
  })

  const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']
  const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
  type DayHours = { open: string; close: string } | null
  const defaultHours = (): Record<string, DayHours> => {
    const result: Record<string, DayHours> = {}
    DAYS.slice(0, 6).forEach(d => { result[d] = { open: '09:00', close: '20:00' } })
    result['sun'] = null
    return result
  }
  const [hours, setHours] = useState<Record<string, DayHours>>(defaultHours())
  const [hoursSaved, setHoursSaved] = useState(false)
  const [hoursSaving, setHoursSaving] = useState(false)

  const [previewQuery, setPreviewQuery] = useState('')
  const [previewResponse, setPreviewResponse] = useState('')
  const [previewing, setPreviewing] = useState(false)

  const [docCount, setDocCount] = useState<number | null>(null)
  const [clearing, setClearing] = useState(false)

  useEffect(() => {
    if (!authLoading && !user) router.push('/login?next=/business')
  }, [authLoading, user])

  useEffect(() => {
    if (!token) return
    setBizLoading(true)
    fetch(`${API_URL}/api/business/mine`, { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.ok ? r.json() : [])
      .then((list: MyBusiness[]) => {
        setBusinesses(list)
        const id = list[0]?.id || ''
        setBusinessId(id)
        if (id) loadBusiness(id)
        else setBizLoading(false)
      })
      .catch(() => setBizLoading(false))
  }, [token])

  const loadBusiness = async (id: string) => {
    try {
      const [bizRes, hoursRes, docRes] = await Promise.all([
        fetch(`${API_URL}/api/business/${id}`),
        fetch(`${API_URL}/api/business/${id}/hours`),
        fetch(`${API_URL}/api/business/${id}/documents`),
      ])
      if (bizRes.ok) {
        const data = await bizRes.json()
        setForm({
          name: data.name || '',
          agent_name: data.agent_name || 'Sara',
          language: data.language || 'both',
          owner_name: data.owner_name || user?.name || '',
          owner_email: data.owner_email || user?.email || '',
          context: data.context || '',
        })
      }
      if (hoursRes.ok) {
        const { hours: h } = await hoursRes.json()
        if (h && Object.keys(h).length) setHours(h)
      }
      if (docRes.ok) {
        const { chunks_indexed } = await docRes.json()
        setDocCount(chunks_indexed)
      }
    } catch {}
    setBizLoading(false)
  }

  const handleSaveHours = async () => {
    if (!businessId || !token) return
    setHoursSaving(true)
    try {
      await fetch(`${API_URL}/api/business/${businessId}/hours`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ hours }),
      })
      setHoursSaved(true)
      setTimeout(() => setHoursSaved(false), 3000)
    } catch {}
    setHoursSaving(false)
  }

  const handlePreview = async () => {
    if (!previewQuery.trim() || !businessId || !token) return
    setPreviewing(true)
    setPreviewResponse('')
    try {
      const res = await fetch(`${API_URL}/api/business/${businessId}/preview`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ query: previewQuery }),
      })
      if (res.ok) {
        const data = await res.json()
        setPreviewResponse(data.agent_response)
      }
    } catch {}
    setPreviewing(false)
  }

  const handleClearDocs = async () => {
    if (!businessId || !token || !confirm('Clear all indexed documents for this business? Sara will only use the Business Info text until you upload again.')) return
    setClearing(true)
    try {
      await fetch(`${API_URL}/api/business/${businessId}/documents`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })
      setDocCount(0)
      setUploadStatus('')
    } catch {}
    setClearing(false)
  }

  const handleBizChange = (id: string) => {
    setBusinessId(id)
    setBizLoading(true)
    setSaved(false)
    loadBusiness(id)
  }

  const set = (k: keyof typeof form) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
      setForm(f => ({ ...f, [k]: e.target.value }))

  const handleSave = async () => {
    if (!businessId || !token) return
    setSaving(true)
    setError('')
    setSaved(false)
    try {
      const res = await fetch(`${API_URL}/api/business/${businessId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(form),
      })
      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.detail || 'Failed to save changes')
      }
      setSaved(true)
      setTimeout(() => setSaved(false), 3000)
    } catch (err: any) {
      setError(err.message || 'Something went wrong')
    }
    setSaving(false)
  }

  const handleUploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !businessId || !token) return
    setUploading(true)
    setUploadStatus('Indexing your document...')
    const body = new FormData()
    body.append('file', file)
    try {
      const res = await fetch(`${API_URL}/api/business/${businessId}/upload`, {
        method: 'POST', body,
        headers: { Authorization: `Bearer ${token}` },
      })
      const data = await res.json()
      setUploadStatus(`Ready! ${data.chunks_indexed} answers indexed.`)
    } catch {
      setUploadStatus('Upload failed. Try again.')
    }
    setUploading(false)
  }

  const inputSt: React.CSSProperties = {
    width: '100%', padding: '12px 14px',
    border: `1.5px solid ${P.surfaceBorder}`, borderRadius: 10,
    fontSize: 15, outline: 'none', background: P.surface,
    color: P.text, fontFamily: 'inherit', transition: 'border-color .2s',
  }

  const labelSt: React.CSSProperties = {
    display: 'block', marginBottom: 6, fontWeight: 600, fontSize: 13, color: P.emeraldDeep,
  }

  const cardSt: React.CSSProperties = {
    background: P.surface, borderRadius: 20, padding: '36px 32px',
    border: `1px solid ${P.surfaceBorder}`,
    boxShadow: isDark ? '0 8px 40px rgba(0,0,0,0.4)' : '0 8px 40px rgba(16,185,129,0.10)',
    transition: 'background .3s',
  }

  if (authLoading || (bizLoading && !businessId)) {
    return (
      <div style={{ background: P.bg, minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Navbar />
        <p style={{ color: P.textMuted, fontSize: 16 }}>Loading...</p>
      </div>
    )
  }

  if (!bizLoading && businesses.length === 0) {
    return (
      <div style={{ background: P.bg, minHeight: '100vh', transition: 'background .3s' }}>
        <Navbar />
        <Head><title>My Business – VoiceIQ</title></Head>
        <div style={{ maxWidth: 560, margin: '0 auto', padding: '140px 24px', textAlign: 'center' }}>
          <div style={{ fontSize: 64, marginBottom: 20 }}>🏪</div>
          <h2 style={{ fontSize: 24, fontWeight: 800, color: P.emeraldDeep, marginBottom: 12 }}>No Business Yet</h2>
          <p style={{ color: P.gray, fontSize: 16, lineHeight: 1.6, marginBottom: 32 }}>
            Set up your AI receptionist first to access business settings.
          </p>
          <Link href="/setup" style={{ padding: '14px 32px', background: P.emerald, color: '#fff', borderRadius: 12, fontWeight: 700, fontSize: 16 }}>
            Set Up My AI Receptionist →
          </Link>
        </div>
      </div>
    )
  }

  const currentBiz = businesses.find(b => b.id === businessId)

  return (
    <div style={{ transition: 'background .3s', background: P.bg, minHeight: '100vh' }}>
      <Navbar />
      <Head><title>My Business – VoiceIQ</title></Head>
      <div style={{ maxWidth: 640, margin: '0 auto', padding: '88px 16px 60px' }}>
        <BackButton />

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 28, flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h1 style={{ fontSize: 26, fontWeight: 800, color: P.text, marginBottom: 2 }}>My Business</h1>
            <p style={{ color: P.textMuted, fontSize: 14 }}>Edit your business details that Sara uses on calls.</p>
          </div>
          {businesses.length > 1 && (
            <select
              value={businessId}
              onChange={e => handleBizChange(e.target.value)}
              style={{ border: `1.5px solid ${P.surfaceBorder}`, borderRadius: 8, padding: '6px 12px', fontSize: 14, background: P.surface, color: P.text, outline: 'none', cursor: 'pointer' }}
            >
              {businesses.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          )}
        </div>

        {error && (
          <div style={{ background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: 10, padding: '12px 16px', marginBottom: 20, color: '#DC2626', fontSize: 14 }}>
            ⚠️ {error}
          </div>
        )}

        <div style={cardSt}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div>
              <label style={labelSt}>Business Name</label>
              <input style={inputSt} value={form.name} onChange={set('name')} placeholder="City Dental Clinic" />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16 }}>
              <div>
                <label style={labelSt}>Agent Name</label>
                <input style={inputSt} value={form.agent_name} onChange={set('agent_name')} placeholder="Sara" />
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
              <label style={labelSt}>Owner Name</label>
              <input style={inputSt} value={form.owner_name} onChange={set('owner_name')} placeholder="Your name" />
            </div>

            <div>
              <label style={labelSt}>Owner Email</label>
              <input style={inputSt} type="email" value={form.owner_email} onChange={set('owner_email')} placeholder="you@example.com" />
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
                Sara only answers from this content. The more detail, the better.
              </p>
            </div>

            <div>
              <label style={labelSt}>Upload a document (PDF, DOCX, TXT)</label>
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

            {/* RAG document management */}
            {docCount !== null && (
              <div style={{ background: isDark ? '#1C2128' : '#f9fafb', borderRadius: 10, padding: '16px 18px', border: `1px solid ${P.surfaceBorder}` }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <p style={{ fontWeight: 600, fontSize: 14, color: P.text, marginBottom: 2 }}>
                      Indexed Document{docCount !== 1 ? 's' : ''}
                    </p>
                    <p style={{ color: P.textMuted, fontSize: 13 }}>
                      {docCount > 0 ? `${docCount} chunks indexed — Sara uses these for answers` : 'No documents indexed yet'}
                    </p>
                  </div>
                  {docCount > 0 && (
                    <button
                      onClick={handleClearDocs}
                      disabled={clearing}
                      style={{ padding: '7px 14px', background: '#fef2f2', color: '#b91c1c', border: '1.5px solid #fca5a5', borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}
                    >
                      {clearing ? '...' : '🗑 Clear Docs'}
                    </button>
                  )}
                </div>
              </div>
            )}

            <button
              onClick={handleSave}
              disabled={saving || !form.name}
              style={{
                padding: '14px', border: 'none', borderRadius: 10,
                fontSize: 15, fontWeight: 700, cursor: saving || !form.name ? 'not-allowed' : 'pointer',
                background: saving || !form.name ? P.surfaceBorder : P.emerald,
                color: saving || !form.name ? P.gray : '#fff',
                boxShadow: saving || !form.name ? 'none' : `0 6px 18px ${P.emerald}44`,
                marginTop: 4, transition: 'all .2s',
              }}
            >
              {saving ? 'Saving...' : saved ? '✓ Saved!' : 'Save Changes'}
            </button>
          </div>
        </div>

        {/* Business Hours */}
        <div style={{ ...cardSt, marginTop: 24 }}>
          <h2 style={{ fontSize: 17, fontWeight: 700, color: P.text, marginBottom: 4 }}>Business Hours</h2>
          <p style={{ color: P.textMuted, fontSize: 13, marginBottom: 20 }}>
            Sara will tell callers whether you're open or closed based on Pakistan Standard Time.
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {DAYS.map((day, i) => {
              const h = hours[day]
              const isOpen = h !== null && h !== undefined
              return (
                <div key={day} style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                  <span style={{ width: 76, fontSize: 14, fontWeight: 600, color: P.text, flexShrink: 0 }}>{DAY_NAMES[i].slice(0, 3)}</span>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer', flexShrink: 0 }}>
                    <input
                      type="checkbox"
                      checked={isOpen}
                      onChange={e => {
                        setHours(prev => ({
                          ...prev,
                          [day]: e.target.checked ? { open: '09:00', close: '20:00' } : null,
                        }))
                      }}
                    />
                    <span style={{ fontSize: 13, color: isOpen ? P.emeraldDk : P.textMuted }}>{isOpen ? 'Open' : 'Closed'}</span>
                  </label>
                  {isOpen && h && (
                    <>
                      <input
                        type="time" value={h.open}
                        onChange={e => setHours(prev => ({ ...prev, [day]: { ...prev[day]!, open: e.target.value } }))}
                        style={{ padding: '6px 10px', border: `1.5px solid ${P.surfaceBorder}`, borderRadius: 8, fontSize: 14, background: P.surface, color: P.text, outline: 'none' }}
                      />
                      <span style={{ color: P.textMuted, fontSize: 13 }}>to</span>
                      <input
                        type="time" value={h.close}
                        onChange={e => setHours(prev => ({ ...prev, [day]: { ...prev[day]!, close: e.target.value } }))}
                        style={{ padding: '6px 10px', border: `1.5px solid ${P.surfaceBorder}`, borderRadius: 8, fontSize: 14, background: P.surface, color: P.text, outline: 'none' }}
                      />
                    </>
                  )}
                </div>
              )
            })}
          </div>
          <button
            onClick={handleSaveHours}
            disabled={hoursSaving}
            style={{
              marginTop: 20, padding: '11px 28px', border: 'none', borderRadius: 10,
              fontSize: 14, fontWeight: 700, cursor: 'pointer',
              background: P.emerald, color: '#fff',
              boxShadow: `0 4px 14px ${P.emerald}44`,
            }}
          >
            {hoursSaving ? 'Saving...' : hoursSaved ? '✓ Hours Saved!' : 'Save Hours'}
          </button>
        </div>

        {/* Agent Preview */}
        <div style={{ ...cardSt, marginTop: 24 }}>
          <h2 style={{ fontSize: 17, fontWeight: 700, color: P.text, marginBottom: 4 }}>Test Sara's Responses</h2>
          <p style={{ color: P.textMuted, fontSize: 13, marginBottom: 16 }}>
            Type any question a caller might ask and see exactly how Sara will answer.
          </p>
          <div style={{ display: 'flex', gap: 10, marginBottom: previewResponse ? 16 : 0 }}>
            <input
              value={previewQuery}
              onChange={e => setPreviewQuery(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handlePreview()}
              placeholder="e.g. Root canal ki fees kya hai?"
              style={{ ...inputSt, flex: 1, padding: '11px 14px' }}
            />
            <button
              onClick={handlePreview}
              disabled={previewing || !previewQuery.trim()}
              style={{
                padding: '11px 22px', background: P.emerald, color: '#fff',
                border: 'none', borderRadius: 10, fontSize: 14, fontWeight: 700,
                cursor: previewing || !previewQuery.trim() ? 'not-allowed' : 'pointer',
                opacity: previewing || !previewQuery.trim() ? 0.6 : 1, flexShrink: 0,
              }}
            >
              {previewing ? '...' : 'Ask Sara →'}
            </button>
          </div>
          {previewResponse && (
            <div style={{ background: P.mintLt, border: `1.5px solid ${P.mint}`, borderRadius: 12, padding: '14px 16px' }}>
              <p style={{ fontSize: 11, fontWeight: 700, color: P.emeraldDk, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8 }}>
                {form.agent_name || 'Sara'} would say:
              </p>
              <p style={{ fontSize: 15, color: P.text, lineHeight: 1.6 }}>{previewResponse}</p>
            </div>
          )}
        </div>

        <div style={{ marginTop: 24, display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
          <Link href={`/call/${businessId}`} target="_blank" style={{
            padding: '10px 20px', background: P.emeraldDk, color: '#fff',
            borderRadius: 8, fontSize: 14, fontWeight: 600,
          }}>
            🎙️ Test Your Agent
          </Link>
          <Link href="/setup" style={{
            padding: '10px 20px', background: P.mintLt, color: P.emeraldDeep,
            border: `1px solid ${P.mint}`, borderRadius: 8, fontSize: 14, fontWeight: 600,
          }}>
            + New Business
          </Link>
        </div>
      </div>
    </div>
  )
}
