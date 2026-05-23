import { useState, useEffect, useCallback, useRef } from 'react'
import { useRouter } from 'next/router'
import Link from 'next/link'
import Head from 'next/head'
import Navbar from '../components/Navbar'
import { useTheme } from '../lib/theme'
import { useAuth } from '../lib/auth'

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

type MyBusiness = { id: string; name: string; agent_name: string; language: string }

type Call = {
  id: number; started_at: number; duration_sec: number
  lead_score: number | null; lead_label: string | null
  caller_name: string | null; summary: string | null
  transcript?: Array<{ role: string; text: string }>
}

type Billing = {
  plan: string; calls_this_month: number; minutes_this_month_sec: number
  limit_label: string; used_label: string; has_stripe: boolean
}

const BADGE_STYLE: Record<string, { bg: string; color: string; border: string }> = {
  HOT:  { bg: '#fff7ed', color: '#c2410c', border: '#fb923c' },
  WARM: { bg: '#f0fdf4', color: '#15803d', border: '#4ade80' },
  COLD: { bg: '#eff6ff', color: '#1d4ed8', border: '#60a5fa' },
}

const SCORE_LEGEND = [
  { label: 'HOT',  color: '#c2410c', bg: '#fff7ed', border: '#fb923c', desc: 'Clear intent to book or buy. Follow up within 2 hours.' },
  { label: 'WARM', color: '#15803d', bg: '#f0fdf4', border: '#4ade80', desc: 'Interested but undecided. A follow-up call converts these.' },
  { label: 'COLD', color: '#1d4ed8', bg: '#eff6ff', border: '#60a5fa', desc: 'General inquiry, no clear intent. Low priority for follow-up.' },
]

function LeadBadge({ label, score }: { label: string | null; score: number | null }) {
  if (!label) return null
  const s = BADGE_STYLE[label] || BADGE_STYLE.COLD
  return (
    <span style={{
      background: s.bg, color: s.color, border: `1px solid ${s.border}`,
      borderRadius: 6, padding: '2px 9px', fontSize: 12, fontWeight: 700, whiteSpace: 'nowrap',
    }}>
      {label} {score ?? '—'}
    </span>
  )
}

function fmt(ts: number | null) {
  if (!ts) return '—'
  return new Date(ts * 1000).toLocaleString('en-PK', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
}

function dur(sec: number | null) {
  if (!sec) return '—'
  const m = Math.floor(sec / 60), s = sec % 60
  return m > 0 ? `${m}m ${s}s` : `${s}s`
}

function waLeadLink(call: Call, businessId: string): string {
  const name = call.caller_name || 'Unknown Caller'
  const label = call.lead_label || ''
  const score = call.lead_score ?? ''
  const msg = [
    `${label === 'HOT' ? '🔥' : '☀️'} *${label} Lead*`,
    `Caller: ${name}`,
    `Score: ${label} ${score}`,
    `Time: ${fmt(call.started_at)}`,
    `Duration: ${dur(call.duration_sec)}`,
    call.summary ? `\nSummary: ${call.summary}` : '',
    `\nBusiness: ${businessId}`,
  ].filter(Boolean).join('\n')
  return `https://wa.me/?text=${encodeURIComponent(msg)}`
}

type InsightSlide = { icon: string; title: string; body: string; color: string; action?: { label: string; href: string } }

function InsightCarousel({ slides, isDark, P }: { slides: InsightSlide[]; isDark: boolean; P: any }) {
  const [idx, setIdx] = useState(0)
  const [animating, setAnimating] = useState(false)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const go = (next: number) => {
    if (animating) return
    setAnimating(true)
    setTimeout(() => {
      setIdx((next + slides.length) % slides.length)
      setAnimating(false)
    }, 200)
  }

  useEffect(() => {
    if (slides.length < 2) return
    timerRef.current = setInterval(() => go(idx + 1), 6000)
    return () => { if (timerRef.current) clearInterval(timerRef.current) }
  }, [idx, slides.length])

  if (slides.length === 0) return null
  const s = slides[idx]

  return (
    <div style={{
      borderRadius: 14, overflow: 'hidden',
      background: isDark ? P.surface : '#FAFFFE',
      border: `1px solid ${P.surfaceBorder}`,
      boxShadow: isDark ? '0 2px 12px rgba(0,0,0,0.3)' : '0 1px 4px rgba(0,0,0,0.07)',
      marginBottom: 24, position: 'relative',
    }}>
      <div style={{ height: 3, background: s.color, transition: 'background .4s' }} />
      <div style={{
        padding: '20px 24px',
        opacity: animating ? 0 : 1,
        transform: animating ? 'translateY(4px)' : 'translateY(0)',
        transition: 'opacity .2s, transform .2s',
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
              <span style={{ fontSize: 24 }}>{s.icon}</span>
              <span style={{ fontSize: 13, fontWeight: 700, color: s.color, textTransform: 'uppercase', letterSpacing: 0.5 }}>Insight</span>
            </div>
            <p style={{ fontWeight: 700, fontSize: 16, color: P.text, marginBottom: 6 }}>{s.title}</p>
            <p style={{ fontSize: 14, color: P.textMuted, lineHeight: 1.6 }}>{s.body}</p>
            {s.action && (
              <Link href={s.action.href} style={{ display: 'inline-block', marginTop: 10, fontSize: 13, fontWeight: 700, color: s.color }}>
                {s.action.label} →
              </Link>
            )}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'flex-end', marginLeft: 16, flexShrink: 0 }}>
            <div style={{ display: 'flex', gap: 6 }}>
              <button onClick={() => go(idx - 1)} style={{ width: 28, height: 28, borderRadius: '50%', background: P.surface, border: `1px solid ${P.surfaceBorder}`, cursor: 'pointer', fontSize: 13, color: P.textMuted, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>‹</button>
              <button onClick={() => go(idx + 1)} style={{ width: 28, height: 28, borderRadius: '50%', background: P.surface, border: `1px solid ${P.surfaceBorder}`, cursor: 'pointer', fontSize: 13, color: P.textMuted, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>›</button>
            </div>
            <div style={{ display: 'flex', gap: 5 }}>
              {slides.map((_, i) => (
                <div key={i} onClick={() => go(i)} style={{ width: i === idx ? 16 : 6, height: 6, borderRadius: 3, background: i === idx ? s.color : P.surfaceBorder, cursor: 'pointer', transition: 'all .3s' }} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function Dashboard() {
  const router = useRouter()
  const { P, isDark } = useTheme()
  const { user, token, loading: authLoading, isAdmin } = useAuth()

  const [myBusinesses, setMyBusinesses] = useState<MyBusiness[]>([])
  const [businessId, setBusinessId] = useState('')
  const [calls, setCalls] = useState<Call[]>([])
  const [billing, setBilling] = useState<Billing | null>(null)
  const [expandedId, setExpandedId] = useState<number | null>(null)
  const [expandedData, setExpandedData] = useState<Call | null>(null)
  const [loading, setLoading] = useState(false)
  const [bizLoading, setBizLoading] = useState(true)
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null)
  const [showLegend, setShowLegend] = useState(false)
  const [filterLabel, setFilterLabel] = useState('')
  const [filterFrom, setFilterFrom]   = useState('')
  const [filterTo, setFilterTo]       = useState('')

  // Redirect unauthenticated users
  useEffect(() => {
    if (!authLoading && !user) router.push('/login')
  }, [authLoading, user])

  // Load owned businesses from session (no client-supplied ID)
  useEffect(() => {
    if (!token) return
    setBizLoading(true)
    fetch(`${API_URL}/api/business/mine`, { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.ok ? r.json() : [])
      .then((list: MyBusiness[]) => {
        setMyBusinesses(list)
        const fromUrl = router.query.biz as string | undefined
        const valid = fromUrl && list.some(b => b.id === fromUrl) ? fromUrl : list[0]?.id || ''
        setBusinessId(valid)
      })
      .catch(() => {})
      .finally(() => setBizLoading(false))
  }, [token])

  const fetchCalls = useCallback(async () => {
    if (!businessId || !token) return
    setLoading(true)
    try {
      const params = new URLSearchParams({ business_id: businessId })
      if (filterLabel) params.set('label', filterLabel)
      if (filterFrom)  params.set('from_ts', String(Math.floor(new Date(filterFrom).getTime() / 1000)))
      if (filterTo)    params.set('to_ts',   String(Math.floor(new Date(filterTo).getTime()   / 1000)))
      const [callsRes, billingRes] = await Promise.all([
        fetch(`${API_URL}/api/calls?${params}`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`${API_URL}/api/stripe/billing/${businessId}`),
      ])
      if (callsRes.ok) setCalls(await callsRes.json())
      if (billingRes.ok) setBilling(await billingRes.json())
      setLastRefresh(new Date())
    } catch {}
    setLoading(false)
  }, [businessId, token, filterLabel, filterFrom, filterTo])

  useEffect(() => {
    fetchCalls()
    const id = setInterval(fetchCalls, 15000)
    return () => clearInterval(id)
  }, [fetchCalls])

  const toggleTranscript = async (callId: number) => {
    if (expandedId === callId) { setExpandedId(null); setExpandedData(null); return }
    try {
      const res = await fetch(`${API_URL}/api/calls/${callId}`)
      if (res.ok) setExpandedData(await res.json())
      setExpandedId(callId)
    } catch {}
  }

  const hot      = calls.filter(c => c.lead_label === 'HOT').length
  const warm     = calls.filter(c => c.lead_label === 'WARM').length
  const avgDur   = calls.length ? Math.round(calls.reduce((a, c) => a + (c.duration_sec || 0), 0) / calls.length) : 0
  const convRate = calls.length ? Math.round(((hot + warm) / calls.length) * 100) : 0

  const currentBiz = myBusinesses.find(b => b.id === businessId)

  const insights: InsightSlide[] = [
    ...(hot > 0 ? [{
      icon: '🔥', title: `${hot} HOT lead${hot > 1 ? 's' : ''} need follow-up`,
      body: 'Hot leads have the highest intent to book. Follow up within 2 hours for best conversion.',
      color: '#EA580C',
    }] : []),
    ...(calls.length > 0 ? [{
      icon: '📊', title: `${convRate}% caller-to-lead conversion`,
      body: `Out of ${calls.length} total call${calls.length > 1 ? 's' : ''}, ${hot + warm} showed buying intent. Industry average is ~35%.`,
      color: '#10B981',
    }] : []),
    ...(avgDur > 0 ? [{
      icon: '⏱️', title: `Avg call: ${dur(avgDur)}`,
      body: avgDur > 120
        ? 'Longer calls mean callers are engaged — great time to collect contact info.'
        : 'Short calls may mean callers need clearer info. Add more FAQs to your business context.',
      color: '#7C3AED',
      action: avgDur <= 120 ? { label: 'Update business info', href: '/business' } : undefined,
    }] : []),
    {
      icon: '📤', title: 'Share your agent link',
      body: `Let customers call ${currentBiz?.name || businessId}'s AI receptionist from WhatsApp, your website, or social media.`,
      color: '#25D366',
      action: { label: 'Test your call link', href: `/call/${businessId}` },
    },
    ...(billing?.plan === 'free' ? [{
      icon: '⚡', title: 'Upgrade for more calls',
      body: 'Free plan handles up to 20 calls/month. Starter at Rs. 3,499/mo gives you 60 calls with full analytics.',
      color: '#F59E0B',
      action: { label: 'View plans', href: '/billing' },
    }] : []),
    {
      icon: '🤖', title: "Improve Sara's answers",
      body: 'Upload your menu, price list, FAQ document, or timings to make Sara more accurate.',
      color: '#0EA5E9',
      action: { label: 'Update business info', href: '/business' },
    },
  ]

  const PLAN_COLORS: Record<string, { bg: string; color: string }> = {
    free:    { bg: isDark ? '#1C2128' : '#f3f4f6', color: isDark ? '#9CA3AF' : '#374151' },
    starter: { bg: isDark ? '#1E3A5F' : '#eff6ff', color: '#1d4ed8' },
    growth:  { bg: isDark ? '#1A3A2A' : '#f0fdf4', color: '#15803d' },
  }

  const cardSt: React.CSSProperties = {
    background: P.surface, borderRadius: 12, padding: '20px 24px',
    boxShadow: isDark ? '0 2px 12px rgba(0,0,0,0.3)' : '0 1px 4px rgba(0,0,0,0.08)',
    border: `1px solid ${P.surfaceBorder}`, transition: 'background .3s',
  }

  if (authLoading || bizLoading) {
    return (
      <div style={{ background: P.bg, minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Navbar />
        <p style={{ color: P.textMuted, fontSize: 16 }}>Loading dashboard...</p>
      </div>
    )
  }

  // Empty state: user has no businesses yet
  if (!bizLoading && myBusinesses.length === 0) {
    return (
      <div style={{ background: P.bg, minHeight: '100vh', transition: 'background .3s' }}>
        <Navbar />
        <div style={{ maxWidth: 560, margin: '0 auto', padding: '140px 24px', textAlign: 'center' }}>
          <div style={{ fontSize: 64, marginBottom: 20 }}>📭</div>
          <h2 style={{ fontSize: 24, fontWeight: 800, color: P.emeraldDeep, marginBottom: 12 }}>No AI Receptionist Yet</h2>
          <p style={{ color: P.gray, fontSize: 16, lineHeight: 1.6, marginBottom: 32 }}>
            Set up your AI receptionist in 10 minutes — free. Sara will answer calls in Urdu
            and English, book appointments, and send you a full lead report after every call.
          </p>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link href="/setup" style={{ padding: '14px 32px', background: P.emerald, color: '#fff', borderRadius: 12, fontWeight: 700, fontSize: 16, boxShadow: `0 8px 24px ${P.emerald}44` }}>
              Set Up My AI Receptionist →
            </Link>
            <a href="/call/city-dental" style={{ padding: '14px 32px', background: P.mintLt, color: P.emeraldDeep, border: `1.5px solid ${P.mint}`, borderRadius: 12, fontWeight: 700, fontSize: 16 }}>
              🎙️ Hear a Demo First
            </a>
          </div>
          <p style={{ color: P.gray, fontSize: 13, marginTop: 20 }}>No credit card · Free to start · Live in 10 minutes</p>
        </div>
      </div>
    )
  }

  return (
    <div style={{ transition: 'background .3s' }}>
      <Navbar />
      <div style={{ maxWidth: 980, margin: '0 auto', padding: '88px 16px 40px' }}>

        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 28, flexWrap: 'wrap', gap: 12 }}>
          <div>
            <Head><title>Dashboard – VoiceIQ</title></Head>
            <h1 style={{ fontSize: 26, fontWeight: 800, color: P.text, marginBottom: 2 }}>Dashboard</h1>
            {/* Business selector — only from owned businesses */}
            {myBusinesses.length === 1 ? (
              <p style={{ color: P.textMuted, fontSize: 14 }}>{currentBiz?.name || businessId}</p>
            ) : (
              <select
                value={businessId}
                onChange={e => setBusinessId(e.target.value)}
                style={{ marginTop: 4, border: `1.5px solid ${P.surfaceBorder}`, borderRadius: 8, padding: '6px 12px', fontSize: 14, background: P.surface, color: P.text, outline: 'none', cursor: 'pointer' }}
              >
                {myBusinesses.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            )}
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <button
              onClick={async () => {
                if (!token || !businessId) return
                try {
                  const res = await fetch(`${API_URL}/api/calls/export/csv?business_id=${businessId}`, {
                    headers: { Authorization: `Bearer ${token}` },
                  })
                  if (!res.ok) return
                  const blob = await res.blob()
                  const url = URL.createObjectURL(blob)
                  const a = document.createElement('a')
                  a.href = url; a.download = `leads_${businessId}.csv`; a.click()
                  URL.revokeObjectURL(url)
                } catch {}
              }}
              style={{ background: P.emeraldDk, color: '#fff', borderRadius: 8, padding: '8px 16px', fontSize: 14, display: 'flex', alignItems: 'center', fontWeight: 600, border: 'none', cursor: 'pointer' }}
            >
              ↓ Export CSV
            </button>
          </div>
        </div>

        {/* Stats */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 16, marginBottom: 20 }}>
          {[
            { label: 'Total Calls',  value: calls.length, icon: '📞' },
            { label: 'HOT Leads',    value: hot,          icon: '🔥' },
            { label: 'WARM Leads',   value: warm,         icon: '☀️' },
            { label: 'Avg Duration', value: dur(avgDur),  icon: '⏱️' },
          ].map(s => (
            <div key={s.label} style={cardSt}>
              <p style={{ color: P.textMuted, fontSize: 12, marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.5, display: 'flex', alignItems: 'center', gap: 5 }}>
                <span>{s.icon}</span>{s.label}
              </p>
              <p style={{ fontSize: 28, fontWeight: 800, color: P.text }}>{s.value}</p>
            </div>
          ))}
        </div>

        {/* Lead scoring legend (toggle) */}
        <div style={{ marginBottom: 20 }}>
          <button
            onClick={() => setShowLegend(v => !v)}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: P.textMuted, fontSize: 13, display: 'flex', alignItems: 'center', gap: 6, padding: 0 }}
          >
            <span style={{ fontSize: 11 }}>{showLegend ? '▲' : '▼'}</span>
            What do HOT / WARM / COLD mean?
          </button>
          {showLegend && (
            <div style={{
              display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 10,
              padding: '16px 18px', borderRadius: 12,
              background: isDark ? P.creamDk : P.mintLt,
              border: `1px solid ${P.surfaceBorder}`,
            }}>
              {SCORE_LEGEND.map(l => (
                <div key={l.label} style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
                  <span style={{ background: l.bg, color: l.color, border: `1px solid ${l.border}`, borderRadius: 6, padding: '2px 9px', fontSize: 12, fontWeight: 700, whiteSpace: 'nowrap', flexShrink: 0, marginTop: 1 }}>{l.label}</span>
                  <span style={{ fontSize: 13, color: P.gray, lineHeight: 1.5 }}>{l.desc}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Insight carousel */}
        {insights.length > 0 && <InsightCarousel slides={insights} isDark={isDark} P={P} />}

        {/* Billing */}
        {billing && (
          <div style={{ ...cardSt, marginBottom: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <span style={{
                background: (PLAN_COLORS[billing.plan] || PLAN_COLORS.free).bg,
                color: (PLAN_COLORS[billing.plan] || PLAN_COLORS.free).color,
                borderRadius: 6, padding: '4px 12px', fontWeight: 700, fontSize: 13, textTransform: 'capitalize',
              }}>
                {billing.plan} plan
              </span>
              <span style={{ color: P.textMuted, fontSize: 14 }}>
                {billing.used_label} used · {billing.limit_label}
              </span>
            </div>
            {billing.plan === 'free' && (
              <Link href="/billing" style={{ background: P.emerald, color: '#fff', borderRadius: 8, padding: '7px 18px', fontSize: 13, fontWeight: 600 }}>
                Upgrade →
              </Link>
            )}
          </div>
        )}

        {/* Call list */}
        <div style={{ ...cardSt, padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: '14px 20px', borderBottom: `1px solid ${P.surfaceBorder}` }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, flexWrap: 'wrap', gap: 8 }}>
              <span style={{ fontWeight: 700, fontSize: 15, color: P.text }}>
                Calls — {currentBiz?.name || businessId}
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                {lastRefresh && (
                  <span style={{ fontSize: 11, color: P.textMuted }}>
                    Updated {lastRefresh.toLocaleTimeString('en-PK', { hour: '2-digit', minute: '2-digit' })}
                  </span>
                )}
                {loading && <span style={{ fontSize: 13, color: P.textMuted }}>Refreshing...</span>}
                <button onClick={fetchCalls} style={{ background: 'none', border: 'none', cursor: 'pointer', color: P.emeraldDk, fontSize: 13, fontWeight: 600, padding: '4px 8px' }}>
                  ↻ Refresh
                </button>
              </div>
            </div>
            {/* Filter bar */}
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
              <select
                value={filterLabel}
                onChange={e => setFilterLabel(e.target.value)}
                style={{ padding: '5px 10px', borderRadius: 7, border: `1.5px solid ${filterLabel ? P.emerald : P.surfaceBorder}`, fontSize: 13, background: P.surface, color: P.text, cursor: 'pointer' }}
              >
                <option value="">All Leads</option>
                <option value="HOT">🔥 HOT</option>
                <option value="WARM">☀️ WARM</option>
                <option value="COLD">❄️ COLD</option>
              </select>
              <input
                type="date" value={filterFrom}
                onChange={e => setFilterFrom(e.target.value)}
                title="From date"
                style={{ padding: '5px 10px', borderRadius: 7, border: `1.5px solid ${filterFrom ? P.emerald : P.surfaceBorder}`, fontSize: 13, background: P.surface, color: P.text }}
              />
              <span style={{ color: P.textMuted, fontSize: 13 }}>→</span>
              <input
                type="date" value={filterTo}
                onChange={e => setFilterTo(e.target.value)}
                title="To date"
                style={{ padding: '5px 10px', borderRadius: 7, border: `1.5px solid ${filterTo ? P.emerald : P.surfaceBorder}`, fontSize: 13, background: P.surface, color: P.text }}
              />
              {(filterLabel || filterFrom || filterTo) && (
                <button
                  onClick={() => { setFilterLabel(''); setFilterFrom(''); setFilterTo('') }}
                  style={{ padding: '5px 12px', borderRadius: 7, border: `1px solid ${P.surfaceBorder}`, background: 'none', fontSize: 12, color: P.textMuted, cursor: 'pointer' }}
                >
                  ✕ Clear
                </button>
              )}
            </div>
          </div>

          {!loading && calls.length === 0 && (
            <div style={{ padding: '48px 20px', textAlign: 'center' }}>
              <div style={{ fontSize: 48, marginBottom: 12 }}>📭</div>
              <p style={{ color: P.textMuted, marginBottom: 8, fontWeight: 600 }}>No calls yet for {currentBiz?.name || businessId}</p>
              <p style={{ color: P.gray, fontSize: 14, marginBottom: 20, maxWidth: 380, margin: '0 auto 20px' }}>
                This is your real-time call log. Once your number is forwarded to Sara, every call will appear here with a transcript and lead score.
              </p>
              <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
                <Link href={`/call/${businessId}`} style={{ background: P.emerald, color: '#fff', borderRadius: 8, padding: '10px 20px', fontSize: 14, fontWeight: 600 }}>
                  🎙️ Test Your Agent
                </Link>
                <a
                  href="https://wa.me/923001234567?text=Hi%20Muhaddas%2C%20I%20need%20help%20setting%20up%20call%20forwarding"
                  target="_blank" rel="noreferrer"
                  style={{ background: '#25D366', color: '#fff', borderRadius: 8, padding: '10px 20px', fontSize: 14, fontWeight: 600 }}
                >
                  💬 Get Forwarding Help
                </a>
              </div>
            </div>
          )}

          {calls.map(call => (
            <div key={call.id} style={{
              borderBottom: `1px solid ${P.surfaceBorder}`,
              outline: call.lead_label === 'HOT' ? '2px solid #fb923c' : 'none',
              margin: call.lead_label === 'HOT' ? 4 : 0,
              borderRadius: call.lead_label === 'HOT' ? 8 : 0,
            }}>
              <div
                onClick={() => toggleTranscript(call.id)}
                style={{ padding: '13px 20px', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, transition: 'background .15s' }}
                onMouseEnter={e => (e.currentTarget.style.background = P.mintLt)}
                onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
              >
                <div style={{ minWidth: 0 }}>
                  <span style={{ fontWeight: 600, fontSize: 15, color: P.text }}>{call.caller_name || 'New Caller'}</span>
                  <span style={{ color: P.textMuted, fontSize: 13, marginLeft: 10 }}>{fmt(call.started_at)}</span>
                  <span style={{ color: P.textMuted, fontSize: 13, marginLeft: 10 }}>{dur(call.duration_sec)}</span>
                </div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexShrink: 0 }}>
                  <LeadBadge label={call.lead_label} score={call.lead_score} />
                  {(call.lead_label === 'HOT' || call.lead_label === 'WARM') && (
                    <a
                      href={waLeadLink(call, businessId)}
                      target="_blank" rel="noopener noreferrer"
                      onClick={e => e.stopPropagation()}
                      title="Share lead on WhatsApp"
                      style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 30, height: 30, borderRadius: 8, background: '#25D366', color: '#fff', fontSize: 15, textDecoration: 'none', flexShrink: 0 }}
                    >✉</a>
                  )}
                  <span style={{ color: P.textMuted, fontSize: 12 }}>{expandedId === call.id ? '▲' : '▼'}</span>
                </div>
              </div>

              {expandedId === call.id && expandedData && (
                <div style={{ padding: '12px 20px 20px', borderTop: `1px solid ${P.surfaceBorder}`, background: P.mintLt }}>
                  {/* Lead score explanation */}
                  {call.lead_label && (
                    <div style={{ marginBottom: 14, display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                      <LeadBadge label={call.lead_label} score={call.lead_score} />
                      <span style={{ fontSize: 13, color: P.gray }}>
                        {SCORE_LEGEND.find(l => l.label === call.lead_label)?.desc}
                      </span>
                    </div>
                  )}
                  {call.summary && (
                    <div style={{ marginBottom: 14 }}>
                      <p style={{ fontSize: 11, fontWeight: 700, color: P.emeraldDk, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 6 }}>AI Summary</p>
                      <p style={{ fontSize: 14, color: P.mid, lineHeight: 1.5 }}>{call.summary}</p>
                    </div>
                  )}
                  <p style={{ fontSize: 11, color: P.textMuted, fontWeight: 700, marginBottom: 10, textTransform: 'uppercase', letterSpacing: 0.5 }}>Transcript</p>
                  {(expandedData.transcript || []).length === 0 ? (
                    <p style={{ color: P.textMuted, fontSize: 13 }}>No transcript recorded for this call.</p>
                  ) : (
                    (expandedData.transcript || []).map((turn, i) => (
                      <div key={i} style={{ marginBottom: 8, display: 'flex', gap: 8 }}>
                        <span style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: turn.role === 'user' ? P.emeraldDk : '#7C3AED', whiteSpace: 'nowrap', marginTop: 2 }}>
                          {turn.role === 'user' ? 'Caller' : (currentBiz?.agent_name || 'Sara')}:
                        </span>
                        <span style={{ fontSize: 14, lineHeight: 1.5, color: P.text }}>{turn.text}</span>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Action bar */}
        <div style={{ marginTop: 24, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <Link href={`/appointments?biz=${businessId}`} style={{ background: P.emerald, color: '#fff', borderRadius: 8, padding: '10px 20px', fontSize: 14, fontWeight: 600 }}>
            📅 Appointments
          </Link>
          <Link href={`/analytics?biz=${businessId}`} style={{ background: P.emeraldDk, color: '#fff', borderRadius: 8, padding: '10px 20px', fontSize: 14, fontWeight: 600 }}>
            📊 Analytics
          </Link>
          <Link href="/business" style={{ background: P.mintLt, color: P.emeraldDeep, border: `1px solid ${P.mint}`, borderRadius: 8, padding: '10px 20px', fontSize: 14, fontWeight: 600 }}>
            ✏️ Edit Business
          </Link>
          <Link href="/setup" style={{ background: P.mintLt, color: P.emeraldDeep, border: `1px solid ${P.mint}`, borderRadius: 8, padding: '10px 20px', fontSize: 14, fontWeight: 600 }}>
            + New Business
          </Link>
          <Link href={`/call/${businessId}`} target="_blank" style={{ background: isDark ? '#1C2128' : '#F3F4F6', color: P.textMuted, border: `1px solid ${P.surfaceBorder}`, borderRadius: 8, padding: '10px 20px', fontSize: 14, fontWeight: 600 }}>
            🎙️ Test Call
          </Link>
          <Link href="/change-password" style={{ background: isDark ? '#1C2128' : '#F3F4F6', color: P.textMuted, border: `1px solid ${P.surfaceBorder}`, borderRadius: 8, padding: '10px 20px', fontSize: 14, fontWeight: 600 }}>
            🔑 Change Password
          </Link>
          {isAdmin && (
            <Link href="/admin" style={{ background: isDark ? '#1C2128' : '#F3F4F6', color: P.textMuted, borderRadius: 8, padding: '10px 20px', fontSize: 14, fontWeight: 600 }}>
              ⚙️ Admin
            </Link>
          )}
        </div>
      </div>
    </div>
  )
}
