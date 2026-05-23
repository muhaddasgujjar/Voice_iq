import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/router'
import Link from 'next/link'
import Head from 'next/head'
import Navbar from '../components/Navbar'
import { useTheme } from '../lib/theme'
import { useAuth } from '../lib/auth'

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

type DayData = { date: string; total: number; hot: number; warm: number; cold: number; avg_dur: number }

type Analytics = {
  business_id:   string
  business_name: string
  days:          number
  calls_per_day: DayData[]
  totals: { calls: number; hot: number; warm: number; cold: number; avg_dur_sec: number; conversion: number }
  busiest_day:   string | null
  trend_pct:     number
  top_interests: string[]
}

function dur(sec: number | null) {
  if (!sec) return '0s'
  const m = Math.floor(sec / 60), s = sec % 60
  return m > 0 ? `${m}m ${s}s` : `${s}s`
}

function BarChart({ data, maxVal, isDark, P }: { data: DayData[]; maxVal: number; isDark: boolean; P: any }) {
  if (!data.length) return <p style={{ color: P.textMuted, fontSize: 14, padding: '20px 0' }}>No data yet.</p>

  // Show at most 30 bars
  const visible = data.slice(-30)

  return (
    <div style={{ overflowX: 'auto' }}>
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 4, minWidth: visible.length * 32, height: 120, padding: '0 4px' }}>
        {visible.map(d => {
          const pct = maxVal > 0 ? (d.total / maxVal) * 100 : 0
          const hotPct  = d.total > 0 ? (d.hot  / d.total) * 100 : 0
          const warmPct = d.total > 0 ? (d.warm / d.total) * 100 : 0

          return (
            <div key={d.date} style={{ flex: 1, minWidth: 20, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, position: 'relative' }} title={`${d.date}: ${d.total} calls`}>
              <span style={{ fontSize: 10, color: P.textMuted, position: 'absolute', top: -18 }}>{d.total || ''}</span>
              <div style={{ width: '100%', height: `${pct}%`, minHeight: d.total ? 4 : 0, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', borderRadius: '4px 4px 0 0', overflow: 'hidden' }}>
                <div style={{ background: '#c2410c', height: `${hotPct}%` }} />
                <div style={{ background: '#15803d', height: `${warmPct}%` }} />
                <div style={{ background: isDark ? '#2563eb' : '#93c5fd', flex: 1 }} />
              </div>
            </div>
          )
        })}
      </div>
      {/* x-axis labels: show first, middle, last */}
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, padding: '0 4px' }}>
        {[visible[0], visible[Math.floor(visible.length / 2)], visible[visible.length - 1]].filter(Boolean).map((d, i) => (
          <span key={i} style={{ fontSize: 11, color: P.textMuted }}>
            {new Date(d.date).toLocaleDateString('en-PK', { month: 'short', day: 'numeric' })}
          </span>
        ))}
      </div>
    </div>
  )
}

function PctBar({ label, pct, color, bg }: { label: string; pct: number; color: string; bg: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 10 }}>
      <span style={{ width: 52, fontSize: 13, fontWeight: 700, color, flexShrink: 0 }}>{label}</span>
      <div style={{ flex: 1, background: bg, borderRadius: 4, height: 10, overflow: 'hidden' }}>
        <div style={{ width: `${pct}%`, background: color, height: '100%', borderRadius: 4, transition: 'width .6s ease' }} />
      </div>
      <span style={{ fontSize: 13, color, fontWeight: 700, width: 36, textAlign: 'right' }}>{pct}%</span>
    </div>
  )
}

export default function AnalyticsPage() {
  const router = useRouter()
  const { P, isDark } = useTheme()
  const { user, token, loading: authLoading } = useAuth()

  const [businessId, setBusinessId] = useState('')
  const [myBusinesses, setMyBusinesses] = useState<{ id: string; name: string }[]>([])
  const [data, setData] = useState<Analytics | null>(null)
  const [days, setDays] = useState(30)
  const [loading, setLoading] = useState(false)
  const [bizLoading, setBizLoading] = useState(true)

  useEffect(() => {
    if (!authLoading && !user) router.push('/login')
  }, [authLoading, user])

  useEffect(() => {
    if (!token) return
    setBizLoading(true)
    fetch(`${API_URL}/api/business/mine`, { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.ok ? r.json() : [])
      .then((list: { id: string; name: string }[]) => {
        setMyBusinesses(list)
        const fromUrl = router.query.biz as string | undefined
        const valid = fromUrl && list.some(b => b.id === fromUrl) ? fromUrl : list[0]?.id || ''
        setBusinessId(valid)
      })
      .catch(() => {})
      .finally(() => setBizLoading(false))
  }, [token])

  const fetchAnalytics = useCallback(async () => {
    if (!businessId || !token) return
    setLoading(true)
    try {
      const res = await fetch(`${API_URL}/api/analytics/${businessId}?days=${days}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (res.ok) setData(await res.json())
    } catch {}
    setLoading(false)
  }, [businessId, days, token])

  useEffect(() => { fetchAnalytics() }, [fetchAnalytics])

  const cardSt: React.CSSProperties = {
    background: P.surface, borderRadius: 14, padding: '22px 24px',
    boxShadow: isDark ? '0 2px 12px rgba(0,0,0,0.3)' : '0 1px 4px rgba(0,0,0,0.08)',
    border: `1px solid ${P.surfaceBorder}`,
  }

  if (authLoading || bizLoading) {
    return (
      <div style={{ background: P.bg, minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Navbar />
        <p style={{ color: P.textMuted }}>Loading...</p>
      </div>
    )
  }

  const maxVal = data ? Math.max(...data.calls_per_day.map(d => d.total), 1) : 1
  const totals = data?.totals
  const trend = data?.trend_pct ?? 0

  return (
    <div style={{ background: P.bg, minHeight: '100vh', transition: 'background .3s' }}>
      <Head><title>Analytics – VoiceIQ</title></Head>
      <Navbar />
      <div style={{ maxWidth: 960, margin: '0 auto', padding: '88px 16px 48px' }}>

        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 28, flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h1 style={{ fontSize: 26, fontWeight: 800, color: P.text, marginBottom: 4 }}>Analytics</h1>
            {myBusinesses.length > 1 ? (
              <select
                value={businessId} onChange={e => setBusinessId(e.target.value)}
                style={{ border: `1.5px solid ${P.surfaceBorder}`, borderRadius: 8, padding: '6px 12px', fontSize: 14, background: P.surface, color: P.text, outline: 'none' }}
              >
                {myBusinesses.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            ) : (
              <p style={{ color: P.textMuted, fontSize: 14 }}>{data?.business_name || businessId}</p>
            )}
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            {[7, 14, 30, 60].map(d => (
              <button
                key={d}
                onClick={() => setDays(d)}
                style={{
                  padding: '6px 14px', borderRadius: 20, fontSize: 13, fontWeight: 600, cursor: 'pointer',
                  background: days === d ? P.emerald : P.surface,
                  color: days === d ? '#fff' : P.textMuted,
                  border: `1.5px solid ${days === d ? P.emerald : P.surfaceBorder}`,
                }}
              >
                {d}d
              </button>
            ))}
            <Link href="/dashboard" style={{ background: P.mintLt, color: P.emeraldDeep, borderRadius: 8, padding: '8px 16px', fontSize: 14, fontWeight: 600, border: `1px solid ${P.mint}` }}>
              ← Dashboard
            </Link>
          </div>
        </div>

        {loading && !data && (
          <p style={{ color: P.textMuted, padding: '40px 0', textAlign: 'center' }}>Loading analytics...</p>
        )}

        {data && (
          <>
            {/* KPI row */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 14, marginBottom: 24 }}>
              {[
                { label: 'Total Calls',      value: totals!.calls,                  icon: '📞', color: P.text },
                { label: 'HOT Leads',        value: totals!.hot,                    icon: '🔥', color: '#c2410c' },
                { label: 'WARM Leads',       value: totals!.warm,                   icon: '☀️', color: '#15803d' },
                { label: 'Conversion',       value: `${totals!.conversion}%`,       icon: '📈', color: '#7C3AED' },
                { label: 'Avg Duration',     value: dur(totals!.avg_dur_sec),       icon: '⏱️', color: P.text },
              ].map(s => (
                <div key={s.label} style={cardSt}>
                  <p style={{ color: P.textMuted, fontSize: 11, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 6, display: 'flex', gap: 5, alignItems: 'center' }}>
                    <span>{s.icon}</span>{s.label}
                  </p>
                  <p style={{ fontSize: 26, fontWeight: 800, color: s.color }}>{s.value}</p>
                </div>
              ))}
            </div>

            {/* Trend + busiest day */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14, marginBottom: 24 }}>
              <div style={{ ...cardSt, display: 'flex', alignItems: 'center', gap: 14 }}>
                <span style={{ fontSize: 36 }}>{trend >= 0 ? '📈' : '📉'}</span>
                <div>
                  <p style={{ fontWeight: 700, fontSize: 15, color: trend >= 0 ? '#15803d' : '#b91c1c', marginBottom: 2 }}>
                    {trend >= 0 ? '+' : ''}{trend}% vs last week
                  </p>
                  <p style={{ color: P.textMuted, fontSize: 13 }}>Week-over-week trend</p>
                </div>
              </div>
              <div style={{ ...cardSt, display: 'flex', alignItems: 'center', gap: 14 }}>
                <span style={{ fontSize: 36 }}>📅</span>
                <div>
                  <p style={{ fontWeight: 700, fontSize: 15, color: P.text, marginBottom: 2 }}>
                    {data.busiest_day || '—'}
                  </p>
                  <p style={{ color: P.textMuted, fontSize: 13 }}>Busiest day of week</p>
                </div>
              </div>
            </div>

            {/* Call volume chart */}
            <div style={{ ...cardSt, marginBottom: 24 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                <p style={{ fontWeight: 700, fontSize: 15, color: P.text }}>Call Volume — Last {days} Days</p>
                <div style={{ display: 'flex', gap: 14, fontSize: 12 }}>
                  {[['#c2410c', 'HOT'], ['#15803d', 'WARM'], [isDark ? '#2563eb' : '#93c5fd', 'COLD']].map(([c, l]) => (
                    <span key={l} style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                      <span style={{ width: 10, height: 10, borderRadius: 2, background: c as string, display: 'inline-block' }} />
                      <span style={{ color: P.textMuted }}>{l}</span>
                    </span>
                  ))}
                </div>
              </div>
              <BarChart data={data.calls_per_day} maxVal={maxVal} isDark={isDark} P={P} />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 20, marginBottom: 24 }}>
              {/* Lead breakdown */}
              <div style={cardSt}>
                <p style={{ fontWeight: 700, fontSize: 15, color: P.text, marginBottom: 20 }}>Lead Breakdown</p>
                {totals!.calls > 0 ? (
                  <>
                    <PctBar label="HOT"  pct={Math.round(totals!.hot  / totals!.calls * 100)} color="#c2410c" bg="#fff7ed" />
                    <PctBar label="WARM" pct={Math.round(totals!.warm / totals!.calls * 100)} color="#15803d" bg="#f0fdf4" />
                    <PctBar label="COLD" pct={Math.round(totals!.cold / totals!.calls * 100)} color="#1d4ed8" bg="#eff6ff" />
                  </>
                ) : (
                  <p style={{ color: P.textMuted, fontSize: 14 }}>No calls in this period.</p>
                )}
              </div>

              {/* Top interests */}
              <div style={cardSt}>
                <p style={{ fontWeight: 700, fontSize: 15, color: P.text, marginBottom: 16 }}>What Callers Ask About</p>
                {data.top_interests.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {data.top_interests.map((interest, i) => (
                      <div key={interest} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <span style={{
                          width: 22, height: 22, borderRadius: '50%', flexShrink: 0,
                          background: P.mintLt, color: P.emeraldDeep,
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          fontSize: 12, fontWeight: 700,
                        }}>{i + 1}</span>
                        <span style={{ fontSize: 14, color: P.text, textTransform: 'capitalize' }}>{interest}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p style={{ color: P.textMuted, fontSize: 14 }}>Not enough data yet.</p>
                )}
              </div>
            </div>
          </>
        )}

        {/* Action bar */}
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <Link href="/appointments" style={{ background: P.emerald, color: '#fff', borderRadius: 8, padding: '10px 20px', fontSize: 14, fontWeight: 600 }}>
            📅 Manage Appointments
          </Link>
          <Link href="/dashboard" style={{ background: P.mintLt, color: P.emeraldDeep, border: `1px solid ${P.mint}`, borderRadius: 8, padding: '10px 20px', fontSize: 14, fontWeight: 600 }}>
            ← Call Log
          </Link>
          <a href={`${API_URL}/api/calls/export/csv?business_id=${businessId}`}
            style={{ background: P.surface, color: P.textMuted, border: `1px solid ${P.surfaceBorder}`, borderRadius: 8, padding: '10px 20px', fontSize: 14, fontWeight: 600 }}>
            ↓ Export CSV
          </a>
        </div>
      </div>
    </div>
  )
}
