import { useState, useEffect } from 'react'
import { useRouter } from 'next/router'
import Link from 'next/link'
import Head from 'next/head'
import { useTheme } from '../lib/theme'
import { useAuth } from '../lib/auth'
import Navbar from '../components/Navbar'
import BackButton from '../components/BackButton'

const API_URL    = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'
const ADMIN_EMAIL = process.env.NEXT_PUBLIC_ADMIN_EMAIL || 'muhaddasbasit260@gmail.com'

type Overview = {
  total_businesses: number; total_users: number; total_calls: number
  hot_leads: number; warm_leads: number
  recent_activity: Array<{ business_id: string; started_at: number; lead_label: string; caller_name: string; duration_sec: number }>
}
type BizRow = {
  id: string; name: string; owner_name: string; owner_email: string
  agent_name: string; language: string; plan: string
  calls_this_month: number; total_calls: number; hot_leads: number; created_at: number
}
type UserRow  = { id: number; name: string; email: string; plan: string; created_at: number }
type CallRow  = { id: number; business_id: string; started_at: number; duration_sec: number; lead_label: string; lead_score: number; caller_name: string }

type ContactRow = { id: number; name: string; business: string; phone: string; email: string; message: string; created_at: number }
type Tab = 'overview' | 'businesses' | 'users' | 'calls' | 'contacts'

function fmt(ts: number | null) {
  if (!ts) return '—'
  return new Date(ts * 1000).toLocaleDateString('en-PK', { month: 'short', day: 'numeric', year: 'numeric' })
}
function fmtTime(ts: number | null) {
  if (!ts) return '—'
  return new Date(ts * 1000).toLocaleString('en-PK', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
}
function dur(sec: number | null) {
  if (!sec) return '—'
  const m = Math.floor(sec / 60), s = sec % 60
  return m > 0 ? `${m}m ${s}s` : `${s}s`
}

const PLAN_COLORS: Record<string, { bg: string; color: string }> = {
  free:     { bg: '#F3F4F6', color: '#374151' },
  starter:  { bg: '#EFF6FF', color: '#1D4ED8' },
  growth:   { bg: '#F0FDF4', color: '#15803D' },
  business: { bg: '#FDF4FF', color: '#7C3AED' },
}
const LABEL_COLORS: Record<string, { bg: string; color: string; border: string }> = {
  HOT:  { bg: '#FFF7ED', color: '#C2410C', border: '#FB923C' },
  WARM: { bg: '#F0FDF4', color: '#15803D', border: '#4ADE80' },
  COLD: { bg: '#EFF6FF', color: '#1D4ED8', border: '#60A5FA' },
}

export default function Admin() {
  const { P, isDark } = useTheme()
  const { user, token, loading, isAdmin } = useAuth()
  const router = useRouter()

  const [tab, setTab]           = useState<Tab>('overview')
  const [overview, setOverview] = useState<Overview | null>(null)
  const [businesses, setBiz]    = useState<BizRow[]>([])
  const [users, setUsers]       = useState<UserRow[]>([])
  const [calls, setCalls]       = useState<CallRow[]>([])
  const [contacts, setContacts] = useState<ContactRow[]>([])
  const [fetching, setFetching] = useState(false)
  const [deletingId, setDel]    = useState<string | null>(null)
  const [planTarget, setPlanTarget] = useState<{ id: string; plan: string } | null>(null)

  const authHeaders = { Authorization: `Bearer ${token}` }

  // Auth guard
  useEffect(() => {
    if (loading) return
    if (!user) { router.replace('/login?next=/admin'); return }
    if (!isAdmin) { router.replace('/dashboard'); return }
  }, [user, loading, isAdmin])

  // Fetch on tab change
  useEffect(() => {
    if (!token || !user || !isAdmin) return
    const f = async () => {
      setFetching(true)
      try {
        if (tab === 'overview' && !overview) {
          const r = await fetch(`${API_URL}/api/admin/overview`, { headers: authHeaders })
          if (r.ok) setOverview(await r.json())
        }
        if (tab === 'businesses' && businesses.length === 0) {
          const r = await fetch(`${API_URL}/api/admin/businesses`, { headers: authHeaders })
          if (r.ok) setBiz(await r.json())
        }
        if (tab === 'users' && users.length === 0) {
          const r = await fetch(`${API_URL}/api/admin/users`, { headers: authHeaders })
          if (r.ok) setUsers(await r.json())
        }
        if (tab === 'calls' && calls.length === 0) {
          const r = await fetch(`${API_URL}/api/admin/calls`, { headers: authHeaders })
          if (r.ok) setCalls(await r.json())
        }
        if (tab === 'contacts' && contacts.length === 0) {
          const r = await fetch(`${API_URL}/api/admin/contacts`, { headers: authHeaders })
          if (r.ok) setContacts(await r.json())
        }
      } finally { setFetching(false) }
    }
    f()
  }, [tab, token, user, contacts.length])

  const deleteBiz = async (id: string) => {
    if (!confirm(`Delete business "${id}" and all its call data? This cannot be undone.`)) return
    setDel(id)
    await fetch(`${API_URL}/api/admin/business/${id}`, { method: 'DELETE', headers: authHeaders })
    setBiz(prev => prev.filter(b => b.id !== id))
    setDel(null)
  }

  const setPlan = async () => {
    if (!planTarget) return
    await fetch(`${API_URL}/api/admin/business/${planTarget.id}/plan`, {
      method: 'PATCH', headers: { ...authHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({ plan: planTarget.plan }),
    })
    setBiz(prev => prev.map(b => b.id === planTarget.id ? { ...b, plan: planTarget.plan } : b))
    setPlanTarget(null)
  }

  if (loading || !user) return null

  const card: React.CSSProperties = {
    background: P.surface, borderRadius: 14, padding: '20px 24px',
    border: `1px solid ${P.surfaceBorder}`,
    boxShadow: isDark ? '0 2px 12px rgba(0,0,0,0.3)' : '0 1px 4px rgba(0,0,0,0.07)',
    transition: 'background .3s',
  }

  const tabBtn = (t: Tab, label: string) => (
    <button onClick={() => setTab(t)} style={{
      padding: '8px 18px', borderRadius: 8, fontWeight: 700, fontSize: 14,
      border: 'none', cursor: 'pointer',
      background: tab === t ? P.emerald : 'transparent',
      color: tab === t ? '#fff' : P.textMuted,
      transition: 'all .15s',
    }}>{label}</button>
  )

  const planBadge = (plan: string) => {
    const c = PLAN_COLORS[plan] || PLAN_COLORS.free
    return (
      <span style={{
        background: c.bg, color: c.color,
        borderRadius: 6, padding: '2px 10px', fontSize: 12, fontWeight: 700,
        textTransform: 'capitalize',
      }}>{plan}</span>
    )
  }

  const labelBadge = (label: string | null) => {
    if (!label) return <span style={{ color: P.textMuted, fontSize: 12 }}>—</span>
    const c = LABEL_COLORS[label] || LABEL_COLORS.COLD
    return (
      <span style={{
        background: c.bg, color: c.color, border: `1px solid ${c.border}`,
        borderRadius: 6, padding: '2px 9px', fontSize: 12, fontWeight: 700,
      }}>{label}</span>
    )
  }

  return (
    <div style={{ transition: 'background .3s', background: P.bg, minHeight: '100vh' }}>
      <Head><title>Admin – VoiceIQ</title></Head>
      <Navbar />
      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '88px 16px 48px' }}>
        <BackButton />

        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 28, flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h1 style={{ fontSize: 26, fontWeight: 800, color: P.text, marginBottom: 4 }}>
              Platform Admin
            </h1>
            <p style={{ color: P.textMuted, fontSize: 14 }}>
              Welcome, Muhammad Muhaddas · All data across all businesses
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <Link href="/setup" style={{
              background: P.emerald, color: '#fff', borderRadius: 8,
              padding: '8px 18px', fontSize: 13, fontWeight: 600,
            }}>
              + Add Business
            </Link>
            <a href={`${API_URL}/docs`} target="_blank" rel="noreferrer" style={{
              background: P.mintLt, color: P.emeraldDeep,
              border: `1px solid ${P.mint}`, borderRadius: 8,
              padding: '8px 18px', fontSize: 13, fontWeight: 600,
            }}>
              API Docs
            </a>
          </div>
        </div>

        {/* Tabs */}
        <div style={{
          display: 'flex', gap: 4, marginBottom: 24,
          background: P.surface, border: `1px solid ${P.surfaceBorder}`,
          borderRadius: 10, padding: 4, flexWrap: 'wrap',
          overflowX: 'auto',
        }}>
          {tabBtn('overview', '📊 Overview')}
          {tabBtn('businesses', '🏢 Businesses')}
          {tabBtn('users', '👥 Users')}
          {tabBtn('calls', '📞 All Calls')}
          {tabBtn('contacts', '✉ Contacts')}
        </div>

        {fetching && (
          <p style={{ color: P.textMuted, fontSize: 13, marginBottom: 16 }}>Loading...</p>
        )}

        {/* ── OVERVIEW TAB ── */}
        {tab === 'overview' && overview && (
          <div>
            {/* Stat cards */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16, marginBottom: 28 }}>
              {[
                { label: 'Businesses',  value: overview.total_businesses, icon: '🏢', color: P.emerald },
                { label: 'Users',       value: overview.total_users,      icon: '👥', color: '#7C3AED' },
                { label: 'Total Calls', value: overview.total_calls,      icon: '📞', color: '#0EA5E9' },
                { label: 'HOT Leads',   value: overview.hot_leads,        icon: '🔥', color: '#EA580C' },
                { label: 'WARM Leads',  value: overview.warm_leads,       icon: '☀️', color: '#D97706' },
              ].map(s => (
                <div key={s.label} style={{ ...card, textAlign: 'center' }}>
                  <div style={{ fontSize: 28, marginBottom: 8 }}>{s.icon}</div>
                  <div style={{ fontSize: 32, fontWeight: 800, color: s.color, lineHeight: 1 }}>{s.value}</div>
                  <div style={{ fontSize: 13, color: P.textMuted, marginTop: 6 }}>{s.label}</div>
                </div>
              ))}
            </div>

            {/* Recent activity */}
            <div style={card}>
              <h2 style={{ fontSize: 16, fontWeight: 700, color: P.text, marginBottom: 16 }}>Recent Activity</h2>
              {overview.recent_activity.length === 0 ? (
                <p style={{ color: P.textMuted, fontSize: 14 }}>No calls yet.</p>
              ) : (
                overview.recent_activity.map((a, i) => (
                  <div key={i} style={{
                    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                    padding: '10px 0', borderBottom: i < overview.recent_activity.length - 1 ? `1px solid ${P.surfaceBorder}` : 'none',
                    flexWrap: 'wrap', gap: 8,
                  }}>
                    <div>
                      <span style={{ fontWeight: 600, fontSize: 14, color: P.text }}>{a.caller_name || 'Unknown'}</span>
                      <span style={{ color: P.textMuted, fontSize: 13, marginLeft: 10 }}>{a.business_id}</span>
                    </div>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                      {labelBadge(a.lead_label)}
                      <span style={{ color: P.textMuted, fontSize: 12 }}>{dur(a.duration_sec)}</span>
                      <span style={{ color: P.textMuted, fontSize: 12 }}>{fmtTime(a.started_at)}</span>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Stack info */}
            <div style={{ ...card, marginTop: 20 }}>
              <h2 style={{ fontSize: 16, fontWeight: 700, color: P.text, marginBottom: 16 }}>System Stack</h2>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10 }}>
                {[
                  { label: 'STT',   value: 'Groq Whisper Large v3' },
                  { label: 'LLM',   value: 'LLaMA 3.3 70B (Groq)'  },
                  { label: 'TTS',   value: 'EdgeTTS (Microsoft Neural)' },
                  { label: 'RAG',   value: 'ChromaDB + MiniLM-L12'  },
                  { label: 'DB',    value: 'PostgreSQL'              },
                  { label: 'Calls', value: 'LiveKit WebRTC'          },
                ].map(s => (
                  <div key={s.label} style={{
                    background: P.mintLt, borderRadius: 8, padding: '10px 14px',
                    border: `1px solid ${P.surfaceBorder}`,
                  }}>
                    <p style={{ fontSize: 11, fontWeight: 700, color: P.textMuted, textTransform: 'uppercase', marginBottom: 3 }}>{s.label}</p>
                    <p style={{ fontSize: 13, fontWeight: 600, color: P.text }}>{s.value}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ── BUSINESSES TAB ── */}
        {tab === 'businesses' && (
          <div style={card}>
            <h2 style={{ fontSize: 16, fontWeight: 700, color: P.text, marginBottom: 16 }}>
              All Businesses <span style={{ color: P.textMuted, fontWeight: 400 }}>({businesses.length})</span>
            </h2>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ borderBottom: `2px solid ${P.surfaceBorder}` }}>
                    {['Business', 'Owner', 'Agent', 'Plan', 'Calls/Mo', 'Total', 'HOT', 'Created', 'Actions'].map(h => (
                      <th key={h} style={{ padding: '8px 12px', textAlign: 'left', color: P.textMuted, fontWeight: 600, whiteSpace: 'nowrap' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {businesses.map(b => (
                    <tr key={b.id} style={{ borderBottom: `1px solid ${P.surfaceBorder}` }}>
                      <td style={{ padding: '10px 12px' }}>
                        <div style={{ fontWeight: 600, color: P.text }}>{b.name}</div>
                        <code style={{ fontSize: 11, color: P.emeraldDk }}>{b.id}</code>
                      </td>
                      <td style={{ padding: '10px 12px', color: P.textMuted }}>
                        <div>{b.owner_name || '—'}</div>
                        <div style={{ fontSize: 11 }}>{b.owner_email || '—'}</div>
                      </td>
                      <td style={{ padding: '10px 12px', color: P.text }}>{b.agent_name}</td>
                      <td style={{ padding: '10px 12px' }}>
                        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                          {planBadge(b.plan)}
                          <button
                            onClick={() => setPlanTarget({ id: b.id, plan: b.plan })}
                            style={{ background: 'none', border: 'none', cursor: 'pointer', color: P.textMuted, fontSize: 11, padding: 0 }}
                          >
                            ✎
                          </button>
                        </div>
                      </td>
                      <td style={{ padding: '10px 12px', color: P.text }}>{b.calls_this_month}</td>
                      <td style={{ padding: '10px 12px', color: P.text }}>{b.total_calls}</td>
                      <td style={{ padding: '10px 12px', color: '#EA580C', fontWeight: 700 }}>{b.hot_leads}</td>
                      <td style={{ padding: '10px 12px', color: P.textMuted, whiteSpace: 'nowrap' }}>{fmt(b.created_at)}</td>
                      <td style={{ padding: '10px 12px' }}>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'nowrap' }}>
                          <Link href={`/dashboard?biz=${b.id}`} style={{
                            background: P.mintLt, color: P.emeraldDeep, borderRadius: 6,
                            padding: '4px 10px', fontSize: 12, fontWeight: 600, whiteSpace: 'nowrap',
                          }}>Dashboard</Link>
                          <Link href={`/call/${b.id}`} target="_blank" style={{
                            background: P.emerald, color: '#fff', borderRadius: 6,
                            padding: '4px 10px', fontSize: 12, fontWeight: 600,
                          }}>Test</Link>
                          {b.id !== 'city-dental' && (
                            <button
                              onClick={() => deleteBiz(b.id)}
                              disabled={deletingId === b.id}
                              style={{
                                background: '#FEF2F2', color: '#DC2626', border: '1px solid #FECACA',
                                borderRadius: 6, padding: '4px 10px', fontSize: 12, fontWeight: 600,
                                cursor: 'pointer',
                              }}
                            >
                              {deletingId === b.id ? '...' : 'Del'}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ── USERS TAB ── */}
        {tab === 'users' && (
          <div style={card}>
            <h2 style={{ fontSize: 16, fontWeight: 700, color: P.text, marginBottom: 16 }}>
              All Users <span style={{ color: P.textMuted, fontWeight: 400 }}>({users.length})</span>
            </h2>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ borderBottom: `2px solid ${P.surfaceBorder}` }}>
                    {['ID', 'Name', 'Email', 'Plan', 'Joined'].map(h => (
                      <th key={h} style={{ padding: '8px 12px', textAlign: 'left', color: P.textMuted, fontWeight: 600 }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {users.map(u => (
                    <tr key={u.id} style={{ borderBottom: `1px solid ${P.surfaceBorder}` }}>
                      <td style={{ padding: '10px 12px', color: P.textMuted }}>{u.id}</td>
                      <td style={{ padding: '10px 12px', fontWeight: 600, color: P.text }}>{u.name}</td>
                      <td style={{ padding: '10px 12px', color: P.textMuted }}>
                        {u.email === ADMIN_EMAIL
                          ? <span style={{ color: P.emeraldDk, fontWeight: 700 }}>{u.email} 👑</span>
                          : u.email}
                      </td>
                      <td style={{ padding: '10px 12px' }}>{planBadge(u.plan)}</td>
                      <td style={{ padding: '10px 12px', color: P.textMuted }}>{fmt(u.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ── CALLS TAB ── */}
        {tab === 'calls' && (
          <div style={card}>
            <h2 style={{ fontSize: 16, fontWeight: 700, color: P.text, marginBottom: 16 }}>
              All Calls <span style={{ color: P.textMuted, fontWeight: 400 }}>(latest {calls.length})</span>
            </h2>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ borderBottom: `2px solid ${P.surfaceBorder}` }}>
                    {['Business', 'Caller', 'Time', 'Duration', 'Lead'].map(h => (
                      <th key={h} style={{ padding: '8px 12px', textAlign: 'left', color: P.textMuted, fontWeight: 600 }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {calls.map(c => (
                    <tr key={c.id} style={{
                      borderBottom: `1px solid ${P.surfaceBorder}`,
                      background: c.lead_label === 'HOT' ? '#FFF7ED' : 'transparent',
                    }}>
                      <td style={{ padding: '9px 12px' }}>
                        <code style={{ fontSize: 12, color: P.emeraldDk }}>{c.business_id}</code>
                      </td>
                      <td style={{ padding: '9px 12px', color: P.text }}>{c.caller_name || '—'}</td>
                      <td style={{ padding: '9px 12px', color: P.textMuted, whiteSpace: 'nowrap' }}>{fmtTime(c.started_at)}</td>
                      <td style={{ padding: '9px 12px', color: P.text }}>{dur(c.duration_sec)}</td>
                      <td style={{ padding: '9px 12px' }}>{labelBadge(c.lead_label)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ── CONTACTS TAB ── */}
        {tab === 'contacts' && (
          <div style={card}>
            <h2 style={{ fontSize: 16, fontWeight: 700, color: P.text, marginBottom: 16 }}>
              Landing Page Contacts <span style={{ color: P.textMuted, fontWeight: 400 }}>({contacts.length})</span>
            </h2>
            {contacts.length === 0 && !fetching && (
              <p style={{ color: P.textMuted, fontSize: 14 }}>No contact submissions yet.</p>
            )}
            {contacts.map(c => (
              <div key={c.id} style={{
                padding: '16px 0', borderBottom: `1px solid ${P.surfaceBorder}`,
                display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '4px 24px',
              }}>
                <div>
                  <span style={{ fontWeight: 700, fontSize: 14, color: P.text }}>{c.name}</span>
                  <span style={{ color: P.textMuted, fontSize: 12, marginLeft: 10 }}>{fmtTime(c.created_at)}</span>
                </div>
                <div style={{ textAlign: 'right' }}>
                  {c.phone && (
                    <a href={`https://wa.me/${c.phone.replace(/\D/g,'')}`} target="_blank" rel="noreferrer"
                      style={{ background: '#25D366', color: '#fff', borderRadius: 6, padding: '2px 10px', fontSize: 12, fontWeight: 600, textDecoration: 'none', marginLeft: 6 }}>
                      WhatsApp
                    </a>
                  )}
                  {c.email && (
                    <a href={`mailto:${c.email}`}
                      style={{ background: P.mintLt, color: P.emeraldDeep, borderRadius: 6, padding: '2px 10px', fontSize: 12, fontWeight: 600, textDecoration: 'none', marginLeft: 6 }}>
                      Email
                    </a>
                  )}
                </div>
                <div style={{ fontSize: 13, color: P.textMuted }}>
                  {c.business && <span>Business: <b style={{ color: P.text }}>{c.business}</b> · </span>}
                  {c.email && <span>{c.email}</span>}
                </div>
                <div style={{ gridColumn: '1 / -1', marginTop: 4 }}>
                  <p style={{ fontSize: 14, color: P.text, lineHeight: 1.5, margin: 0 }}>{c.message}</p>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Plan editor modal */}
        {planTarget && (
          <div style={{
            position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100,
          }}>
            <div style={{ ...card, width: 320, padding: '28px 24px' }}>
              <h3 style={{ fontWeight: 700, color: P.text, marginBottom: 16 }}>Change Plan — {planTarget.id}</h3>
              <select
                value={planTarget.plan}
                onChange={e => setPlanTarget({ ...planTarget, plan: e.target.value })}
                style={{
                  width: '100%', padding: '10px 12px', borderRadius: 8,
                  border: `1.5px solid ${P.surfaceBorder}`, fontSize: 14,
                  background: P.surface, color: P.text, marginBottom: 16,
                }}
              >
                {['free', 'starter', 'growth', 'business'].map(p => (
                  <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>
                ))}
              </select>
              <div style={{ display: 'flex', gap: 8 }}>
                <button onClick={setPlan} style={{
                  flex: 1, padding: '10px', background: P.emerald, color: '#fff',
                  border: 'none', borderRadius: 8, fontWeight: 700, cursor: 'pointer',
                }}>Save</button>
                <button onClick={() => setPlanTarget(null)} style={{
                  flex: 1, padding: '10px', background: P.surface, color: P.textMuted,
                  border: `1px solid ${P.surfaceBorder}`, borderRadius: 8, cursor: 'pointer',
                }}>Cancel</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
