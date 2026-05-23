import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/router'
import Link from 'next/link'
import Head from 'next/head'
import Navbar from '../components/Navbar'
import { useTheme } from '../lib/theme'
import { useAuth } from '../lib/auth'

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

type Appt = {
  id: number
  business_id: string
  call_id: number | null
  caller_name: string | null
  caller_phone: string | null
  preferred_time: string | null
  status: 'pending' | 'confirmed' | 'cancelled'
  notes: string | null
  created_at: number
}

type Stats = { total: number; pending: number; confirmed: number; cancelled: number }

const STATUS_STYLE: Record<string, { bg: string; color: string; border: string }> = {
  pending:   { bg: '#FEF3C7', color: '#92400E', border: '#FDE68A' },
  confirmed: { bg: '#f0fdf4', color: '#15803d', border: '#4ade80' },
  cancelled: { bg: '#fef2f2', color: '#b91c1c', border: '#fca5a5' },
}

function fmt(ts: number | null) {
  if (!ts) return '—'
  return new Date(ts * 1000).toLocaleString('en-PK', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
}

export default function Appointments() {
  const router = useRouter()
  const { P, isDark } = useTheme()
  const { user, token, loading: authLoading } = useAuth()

  const [businessId, setBusinessId] = useState('')
  const [myBusinesses, setMyBusinesses] = useState<{ id: string; name: string }[]>([])
  const [appts, setAppts] = useState<Appt[]>([])
  const [stats, setStats] = useState<Stats | null>(null)
  const [filter, setFilter] = useState<'all' | 'pending' | 'confirmed' | 'cancelled'>('all')
  const [loading, setLoading] = useState(false)
  const [updatingId, setUpdatingId] = useState<number | null>(null)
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

  const fetchAppts = useCallback(async () => {
    if (!businessId) return
    setLoading(true)
    try {
      const [aRes, sRes] = await Promise.all([
        fetch(`${API_URL}/api/appointments?business_id=${businessId}${filter !== 'all' ? `&status=${filter}` : ''}`),
        fetch(`${API_URL}/api/appointments/stats/${businessId}`),
      ])
      if (aRes.ok) setAppts(await aRes.json())
      if (sRes.ok) setStats(await sRes.json())
    } catch {}
    setLoading(false)
  }, [businessId, filter])

  useEffect(() => { fetchAppts() }, [fetchAppts])

  const updateStatus = async (id: number, status: string) => {
    setUpdatingId(id)
    try {
      const res = await fetch(`${API_URL}/api/appointments/${id}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      })
      if (res.ok) {
        setAppts(prev => prev.map(a => a.id === id ? { ...a, status: status as any } : a))
        fetchAppts()
      }
    } catch {}
    setUpdatingId(null)
  }

  const deleteAppt = async (id: number) => {
    if (!confirm('Delete this appointment?')) return
    await fetch(`${API_URL}/api/appointments/${id}`, { method: 'DELETE' })
    setAppts(prev => prev.filter(a => a.id !== id))
    fetchAppts()
  }

  const cardSt: React.CSSProperties = {
    background: P.surface, borderRadius: 12, padding: '20px 24px',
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

  const currentBiz = myBusinesses.find(b => b.id === businessId)

  return (
    <div style={{ background: P.bg, minHeight: '100vh', transition: 'background .3s' }}>
      <Head><title>Appointments – VoiceIQ</title></Head>
      <Navbar />
      <div style={{ maxWidth: 900, margin: '0 auto', padding: '88px 16px 48px' }}>

        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 28, flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h1 style={{ fontSize: 26, fontWeight: 800, color: P.text, marginBottom: 4 }}>Appointments</h1>
            {myBusinesses.length > 1 ? (
              <select
                value={businessId} onChange={e => setBusinessId(e.target.value)}
                style={{ border: `1.5px solid ${P.surfaceBorder}`, borderRadius: 8, padding: '6px 12px', fontSize: 14, background: P.surface, color: P.text, outline: 'none' }}
              >
                {myBusinesses.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            ) : (
              <p style={{ color: P.textMuted, fontSize: 14 }}>{currentBiz?.name || businessId}</p>
            )}
          </div>
          <Link href="/dashboard" style={{ background: P.emerald, color: '#fff', borderRadius: 8, padding: '8px 18px', fontSize: 14, fontWeight: 600 }}>
            ← Dashboard
          </Link>
        </div>

        {/* Stats */}
        {stats && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: 14, marginBottom: 24 }}>
            {[
              { label: 'Total',      value: stats.total,     color: P.text },
              { label: 'Pending',    value: stats.pending,   color: '#92400E' },
              { label: 'Confirmed',  value: stats.confirmed, color: '#15803d' },
              { label: 'Cancelled',  value: stats.cancelled, color: '#b91c1c' },
            ].map(s => (
              <div key={s.label} style={cardSt}>
                <p style={{ color: P.textMuted, fontSize: 11, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 6 }}>{s.label}</p>
                <p style={{ fontSize: 28, fontWeight: 800, color: s.color }}>{s.value}</p>
              </div>
            ))}
          </div>
        )}

        {/* Filter tabs */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 20, flexWrap: 'wrap' }}>
          {(['all', 'pending', 'confirmed', 'cancelled'] as const).map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              style={{
                padding: '7px 18px', borderRadius: 20, fontSize: 13, fontWeight: 600, cursor: 'pointer',
                background: filter === f ? P.emerald : P.surface,
                color: filter === f ? '#fff' : P.textMuted,
                border: `1.5px solid ${filter === f ? P.emerald : P.surfaceBorder}`,
                textTransform: 'capitalize',
              }}
            >
              {f}
            </button>
          ))}
        </div>

        {/* Appointment list */}
        <div style={{ ...cardSt, padding: 0, overflow: 'hidden' }}>
          {loading && (
            <p style={{ padding: '20px 24px', color: P.textMuted, fontSize: 14 }}>Loading appointments...</p>
          )}

          {!loading && appts.length === 0 && (
            <div style={{ padding: '48px 24px', textAlign: 'center' }}>
              <div style={{ fontSize: 48, marginBottom: 12 }}>📅</div>
              <p style={{ fontWeight: 700, color: P.text, marginBottom: 8 }}>No appointments yet</p>
              <p style={{ color: P.textMuted, fontSize: 14, maxWidth: 360, margin: '0 auto' }}>
                When Sara books an appointment for a caller, it will appear here. Test it at your{' '}
                <Link href={`/call/${businessId}`} style={{ color: P.emeraldDk, fontWeight: 600 }}>call page</Link>.
              </p>
            </div>
          )}

          {appts.map((a, i) => {
            const st = STATUS_STYLE[a.status] || STATUS_STYLE.pending
            const isUpdating = updatingId === a.id
            return (
              <div key={a.id} style={{
                padding: '18px 20px',
                borderBottom: i < appts.length - 1 ? `1px solid ${P.surfaceBorder}` : 'none',
                display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap',
              }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6, flexWrap: 'wrap' }}>
                    <span style={{ fontWeight: 700, fontSize: 15, color: P.text }}>{a.caller_name || 'Unknown Caller'}</span>
                    <span style={{
                      background: st.bg, color: st.color, border: `1px solid ${st.border}`,
                      borderRadius: 6, padding: '2px 9px', fontSize: 12, fontWeight: 700, textTransform: 'capitalize',
                    }}>
                      {a.status}
                    </span>
                  </div>
                  <p style={{ color: P.textMuted, fontSize: 13, marginBottom: 4 }}>
                    🕐 {a.preferred_time || 'Time not specified'}
                  </p>
                  <p style={{ color: P.textMuted, fontSize: 12 }}>
                    Booked: {fmt(a.created_at)}
                    {a.call_id && <span style={{ marginLeft: 10 }}>· Call #{a.call_id}</span>}
                  </p>
                  {a.notes && (
                    <p style={{ color: P.mid, fontSize: 13, marginTop: 6, fontStyle: 'italic' }}>
                      Note: {a.notes}
                    </p>
                  )}
                </div>
                <div style={{ display: 'flex', gap: 6, flexShrink: 0, flexWrap: 'wrap' }}>
                  {a.status === 'pending' && (
                    <button
                      onClick={() => updateStatus(a.id, 'confirmed')}
                      disabled={isUpdating}
                      style={{ padding: '6px 14px', background: '#f0fdf4', color: '#15803d', border: '1.5px solid #4ade80', borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}
                    >
                      {isUpdating ? '...' : '✓ Confirm'}
                    </button>
                  )}
                  {a.status !== 'cancelled' && (
                    <button
                      onClick={() => updateStatus(a.id, 'cancelled')}
                      disabled={isUpdating}
                      style={{ padding: '6px 14px', background: '#fef2f2', color: '#b91c1c', border: '1.5px solid #fca5a5', borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}
                    >
                      {isUpdating ? '...' : '✕ Cancel'}
                    </button>
                  )}
                  {a.status === 'cancelled' && (
                    <button
                      onClick={() => updateStatus(a.id, 'pending')}
                      disabled={isUpdating}
                      style={{ padding: '6px 14px', background: '#FEF3C7', color: '#92400E', border: '1.5px solid #FDE68A', borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}
                    >
                      ↩ Restore
                    </button>
                  )}
                  <button
                    onClick={() => deleteAppt(a.id)}
                    style={{ padding: '6px 10px', background: 'transparent', color: P.textMuted, border: `1px solid ${P.surfaceBorder}`, borderRadius: 8, fontSize: 13, cursor: 'pointer' }}
                  >
                    🗑
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
