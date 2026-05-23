import { useEffect, useState } from 'react'
import Link from 'next/link'
import Head from 'next/head'
import Navbar from '../components/Navbar'
import BackButton from '../components/BackButton'
import { useTheme } from '../lib/theme'
import { useAuth } from '../lib/auth'
import { useRouter } from 'next/router'

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

type Billing = { plan: string; calls_this_month: number; limit_label: string; used_label: string }

const PLANS = [
  {
    id: 'starter',
    name: 'Starter',
    price: 3499, oldPrice: 6999,
    calls: '60 calls/month (~2 calls/day)',
    tagline: 'Perfect for clinics, salons & small shops',
    highlight: false,
    features: [
      '60 inbound calls/month',
      'Urdu + English support',
      'HOT / WARM / COLD lead scoring',
      'Full call transcripts & summaries',
      'Appointment booking',
      'WhatsApp summary reports',
      '1 business profile',
      'Email + WhatsApp support',
    ],
  },
  {
    id: 'growth',
    name: 'Growth',
    price: 8999, oldPrice: 17999,
    calls: '250 calls/month (~8 calls/day)',
    tagline: 'For busy businesses & multi-branch',
    highlight: true,
    features: [
      '250 inbound calls/month',
      'Everything in Starter',
      '3 business profiles / branches',
      'Advanced analytics dashboard',
      'Custom agent name + personality',
      'Priority WhatsApp support',
      'Monthly lead export (CSV)',
      'Call forwarding rules',
    ],
  },
]

export default function Billing() {
  const { P, isDark } = useTheme()
  const { user, token, loading: authLoading } = useAuth()
  const router = useRouter()
  const [billing, setBilling] = useState<Billing | null>(null)
  const [bizId, setBizId] = useState('')

  useEffect(() => {
    if (!authLoading && !user) router.push('/login')
  }, [authLoading, user])

  useEffect(() => {
    if (!token) return
    fetch(`${API_URL}/api/business/mine`, { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.ok ? r.json() : [])
      .then((list: { id: string }[]) => {
        const id = list[0]?.id
        if (!id) return
        setBizId(id)
        return fetch(`${API_URL}/api/stripe/billing/${id}`)
      })
      .then(r => r && r.ok ? r.json() : null)
      .then(data => { if (data) setBilling(data) })
      .catch(() => {})
  }, [token])

  const currentPlan = billing?.plan || 'free'

  const waMsg = (planName: string) =>
    `https://wa.me/923001234567?text=Hi%20Muhaddas%2C%20I%20want%20to%20upgrade%20to%20the%20${encodeURIComponent(planName)}%20plan%20for%20my%20business%20${encodeURIComponent(bizId)}.`

  const inputSt: React.CSSProperties = {
    background: P.surface, borderRadius: 12, padding: '20px 24px',
    border: `1px solid ${P.surfaceBorder}`,
    boxShadow: isDark ? '0 2px 12px rgba(0,0,0,0.3)' : '0 1px 4px rgba(0,0,0,0.06)',
    transition: 'background .3s',
  }

  return (
    <div style={{ background: P.bg, minHeight: '100vh', transition: 'background .3s' }}>
      <Head><title>Billing – VoiceIQ</title></Head>
      <Navbar />
      <div style={{ maxWidth: 860, margin: '0 auto', padding: '88px 16px 60px' }}>
        <BackButton />

        {/* Current plan status */}
        {billing && (
          <div style={{ ...inputSt, marginBottom: 32, display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
            <div style={{ fontSize: 36 }}>💳</div>
            <div style={{ flex: 1 }}>
              <p style={{ fontWeight: 700, fontSize: 16, color: P.text, marginBottom: 4 }}>
                Current Plan:{' '}
                <span style={{ textTransform: 'capitalize', color: P.emeraldDeep }}>{billing.plan}</span>
              </p>
              <p style={{ color: P.textMuted, fontSize: 14 }}>
                {billing.used_label} used this month · {billing.limit_label}
              </p>
            </div>
            {billing.plan !== 'free' && (
              <div style={{ background: P.mintLt, color: P.emeraldDeep, borderRadius: 8, padding: '6px 14px', fontSize: 13, fontWeight: 700 }}>
                Active ✓
              </div>
            )}
          </div>
        )}

        <div style={{ textAlign: 'center', marginBottom: 40 }}>
          <span style={{ display: 'inline-block', background: '#FEF3C7', color: '#92400E', border: '1px solid #FDE68A', borderRadius: 20, padding: '5px 16px', fontSize: 13, fontWeight: 700, marginBottom: 16 }}>
            Founder's Offer — First 50 Businesses
          </span>
          <h1 style={{ fontSize: 'clamp(26px, 4vw, 40px)', fontWeight: 800, color: P.emeraldDeep, marginBottom: 12 }}>
            Upgrade Your Plan
          </h1>
          <p style={{ color: P.gray, fontSize: 16, maxWidth: 480, margin: '0 auto' }}>
            All prices in PKR. Pay via WhatsApp — bank transfer, Easypaisa, or JazzCash.
            No international card required.
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 24, marginBottom: 36 }}>
          {PLANS.map(plan => {
            const isCurrent = currentPlan === plan.id
            return (
              <div key={plan.id} style={{
                background: plan.highlight ? P.emeraldDeep : P.surface,
                borderRadius: 20, padding: '36px 28px',
                border: plan.highlight ? 'none' : `1px solid ${P.surfaceBorder}`,
                boxShadow: plan.highlight ? `0 20px 48px rgba(16,185,129,0.25)` : '0 2px 12px rgba(16,185,129,0.06)',
                transform: plan.highlight ? 'scale(1.02)' : 'scale(1)',
                position: 'relative',
                transition: 'background .3s',
              }}>
                {plan.highlight && !isCurrent && (
                  <div style={{ position: 'absolute', top: -12, left: '50%', transform: 'translateX(-50%)', background: '#F59E0B', color: '#fff', borderRadius: 20, padding: '4px 16px', fontSize: 12, fontWeight: 700, whiteSpace: 'nowrap' }}>
                    Most Popular
                  </div>
                )}
                {isCurrent && (
                  <div style={{ position: 'absolute', top: -12, left: '50%', transform: 'translateX(-50%)', background: P.emerald, color: '#fff', borderRadius: 20, padding: '4px 16px', fontSize: 12, fontWeight: 700, whiteSpace: 'nowrap' }}>
                    Your Current Plan ✓
                  </div>
                )}
                <p style={{ fontSize: 13, fontWeight: 700, color: plan.highlight ? 'rgba(255,255,255,0.6)' : P.gray, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8 }}>
                  {plan.name}
                </p>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginBottom: 4 }}>
                  <span style={{ fontSize: 34, fontWeight: 800, color: plan.highlight ? '#fff' : P.emeraldDeep, lineHeight: 1 }}>
                    Rs. {plan.price.toLocaleString()}
                  </span>
                  <span style={{ fontSize: 14, color: plan.highlight ? 'rgba(255,255,255,0.6)' : P.gray }}>/month</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                  <span style={{ fontSize: 13, color: plan.highlight ? 'rgba(255,255,255,0.4)' : P.gray, textDecoration: 'line-through' }}>Rs. {plan.oldPrice.toLocaleString()}</span>
                  <span style={{ fontSize: 11, background: '#10B981', color: '#fff', borderRadius: 8, padding: '1px 7px', fontWeight: 700 }}>50% OFF</span>
                </div>
                <p style={{ fontSize: 12, color: plan.highlight ? 'rgba(255,255,255,0.5)' : P.gray, marginBottom: 4 }}>{plan.calls}</p>
                <p style={{ fontSize: 13, color: plan.highlight ? 'rgba(255,255,255,0.75)' : P.mid, marginBottom: 24 }}>{plan.tagline}</p>

                {isCurrent ? (
                  <div style={{ display: 'block', textAlign: 'center', padding: '13px', borderRadius: 10, fontSize: 15, fontWeight: 700, marginBottom: 24, background: plan.highlight ? 'rgba(255,255,255,0.15)' : P.mintLt, color: plan.highlight ? '#fff' : P.emeraldDeep }}>
                    Active Plan ✓
                  </div>
                ) : (
                  <a
                    href={waMsg(plan.name)}
                    target="_blank" rel="noreferrer"
                    style={{
                      display: 'block', textAlign: 'center', padding: '13px', borderRadius: 10, fontSize: 15, fontWeight: 700, marginBottom: 24,
                      background: plan.highlight ? '#fff' : '#25D366',
                      color: plan.highlight ? P.emeraldDeep : '#fff',
                      boxShadow: '0 4px 12px rgba(37,211,102,0.3)',
                    }}
                  >
                    💬 Upgrade via WhatsApp →
                  </a>
                )}

                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {plan.features.map(f => (
                    <div key={f} style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                      <span style={{ color: plan.highlight ? P.emeraldLt : P.emerald, fontSize: 15, flexShrink: 0, marginTop: 1 }}>✓</span>
                      <span style={{ fontSize: 14, color: plan.highlight ? 'rgba(255,255,255,0.9)' : P.text, lineHeight: 1.4 }}>{f}</span>
                    </div>
                  ))}
                </div>
              </div>
            )
          })}
        </div>

        {/* Payment info */}
        <div style={{ ...inputSt, marginBottom: 20 }}>
          <h3 style={{ fontWeight: 700, fontSize: 16, color: P.emeraldDeep, marginBottom: 12 }}>How Payment Works</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16 }}>
            {[
              { icon: '💬', title: 'Message Muhaddas', desc: 'Click "Upgrade via WhatsApp" above. Muhaddas will confirm your plan and send payment details.' },
              { icon: '🏦', title: 'Pay Your Way', desc: 'Bank transfer, Easypaisa, or JazzCash. No international card or USD conversion needed.' },
              { icon: '⚡', title: 'Activated Same Day', desc: "Once payment is confirmed, your plan is upgraded and call limit increases immediately." },
            ].map(s => (
              <div key={s.title}>
                <div style={{ fontSize: 28, marginBottom: 8 }}>{s.icon}</div>
                <p style={{ fontWeight: 700, fontSize: 14, color: P.text, marginBottom: 4 }}>{s.title}</p>
                <p style={{ fontSize: 13, color: P.gray, lineHeight: 1.6 }}>{s.desc}</p>
              </div>
            ))}
          </div>
        </div>

        <p style={{ textAlign: 'center', color: P.gray, fontSize: 13 }}>
          Questions?{' '}
          <a href="https://wa.me/923001234567" target="_blank" rel="noreferrer" style={{ color: P.emeraldDk, fontWeight: 700 }}>
            Chat with Muhaddas on WhatsApp
          </a>
          {' '}· All prices in PKR · No lock-in · Cancel anytime
        </p>
      </div>
    </div>
  )
}
