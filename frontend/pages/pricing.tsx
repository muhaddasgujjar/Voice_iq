import Link from 'next/link'
import { useState } from 'react'
import Head from 'next/head'
import Navbar from '../components/Navbar'
import BackButton from '../components/BackButton'
import { useTheme } from '../lib/theme'
import { useAuth } from '../lib/auth'

const PLANS = [
  {
    id: 'starter',
    name: 'Starter',
    priceMonthly: 3499,
    priceAnnual: 2799,
    oldPrice: 6999,
    callsPerMonth: 60,
    badge: '',
    color: '#059669',
    tagline: 'Perfect for clinics, salons & small shops',
    highlight: false,
    features: [
      '60 inbound calls/month (~2/day)',
      'Urdu + English support',
      'HOT / WARM / COLD lead scoring',
      'Full call transcripts',
      'Appointment booking',
      'WhatsApp summary reports',
      '1 business profile',
      'Email + WhatsApp support',
    ],
    missing: [
      'Multiple business profiles',
      'Advanced analytics',
      'Custom agent personality',
      'Priority support',
    ],
    cta: 'Start Free Setup',
    href: '/setup?plan=starter',
  },
  {
    id: 'growth',
    name: 'Growth',
    priceMonthly: 8999,
    priceAnnual: 7199,
    oldPrice: 17999,
    callsPerMonth: 250,
    badge: 'Most Popular',
    color: '#1D4ED8',
    tagline: 'For busy businesses & multi-branch',
    highlight: true,
    features: [
      '250 inbound calls/month (~8/day)',
      'Everything in Starter',
      '3 business profiles / branches',
      'Advanced analytics dashboard',
      'Custom agent name + personality',
      'Priority WhatsApp support',
      'Monthly lead export (CSV)',
      'Call forwarding rules',
    ],
    missing: [],
    cta: 'Start Growth Setup',
    href: '/setup?plan=growth',
  },
]

const FAQ = [
  {
    q: 'Kya mujhe credit card chahiye sign up ke liye?',
    a: 'Bilkul nahi! Free setup ke liye koi payment info nahi chahiye. Apna business set up karen aur try karen — jab ready hon tabhi upgrade karen.',
  },
  {
    q: 'Call forwarding kaise kaam karta hai?',
    a: 'Aap apne existing Zong, Jazz, Telenor ya Ufone number se calls VoiceIQ par forward karte hain. Yeh ek simple USSD code hota hai (jaise *21*number#). Muhaddas personally aapko WhatsApp par guide karega — 2 minute ka kaam hai.',
  },
  {
    q: 'Can the AI speak both Urdu and English?',
    a: "Yes! VoiceIQ naturally handles Urdu, English, and the code-switching Pakistanis use every day. You don't need to configure anything — it just works.",
  },
  {
    q: 'Agar mere calls monthly limit se zyada ho jayen?',
    a: 'Sara politely informs the caller that the line is temporarily busy and asks them to call back. You can upgrade anytime from your dashboard to increase your limit.',
  },
  {
    q: 'Pricing PKR mein hai ya USD mein?',
    a: 'Sab pricing Pakistani Rupees (PKR) mein hai. Payment bank transfer ya Easypaisa/JazzCash ke through hoti hai. Koi international card ki zaroorat nahi.',
  },
  {
    q: 'Kya mera data safe hai?',
    a: 'Haan. Call transcripts aur customer data sirf aapke dashboard mein hota hai, TLS encryption ke sath. Hum data kabhi third parties ko share nahi karte. Note: hum abhi HIPAA certified nahi hain.',
  },
  {
    q: 'Can I cancel anytime?',
    a: 'Yes. No contracts, no lock-in. Cancel from your dashboard at any time and you keep access until the end of the billing period.',
  },
]

function Stars({ n }: { n: number }) {
  return <span style={{ color: '#F59E0B', fontSize: 16, letterSpacing: 1 }}>{'★'.repeat(n)}{'☆'.repeat(5 - n)}</span>
}

export default function Pricing() {
  const { P, isDark } = useTheme()
  const { user } = useAuth()
  const [openFaq, setOpenFaq] = useState<number | null>(null)
  const [annual, setAnnual] = useState(false)

  const fmt = (n: number) => `Rs. ${n.toLocaleString()}`

  return (
    <div style={{ background: P.bg, minHeight: '100vh', transition: 'background .3s' }}>
      <Head><title>Pricing – VoiceIQ</title></Head>
      <Navbar transparent />
      <div style={{ padding: '88px 24px 0' }}>
        <BackButton />
      </div>

      {/* ── HERO ──────────────────────────────────────────────────────────── */}
      <section style={{
        padding: '100px 24px 80px', textAlign: 'center',
        background: isDark
          ? `radial-gradient(ellipse 70% 50% at 50% 0%, #022C22 0%, transparent 70%)`
          : `radial-gradient(ellipse 70% 50% at 50% 0%, ${P.mint} 0%, transparent 70%)`,
      }}>
        <span style={{
          display: 'inline-block',
          background: '#FEF3C7', color: '#92400E',
          border: '1px solid #FDE68A',
          borderRadius: 20, padding: '5px 16px', fontSize: 13, fontWeight: 700, marginBottom: 20,
        }}>
          Founder's Offer — First 50 Businesses
        </span>

        <h1 style={{
          fontSize: 'clamp(32px, 5vw, 52px)', fontWeight: 800,
          color: P.emeraldDeep, marginBottom: 16, lineHeight: 1.15,
        }}>
          Less Than a Part-Time<br />
          <span style={{
            background: `linear-gradient(135deg, ${P.emerald}, ${P.emeraldDk})`,
            WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
          }}>Receptionist</span>
        </h1>

        <p style={{ color: P.gray, fontSize: 18, maxWidth: 560, margin: '0 auto 16px', lineHeight: 1.6 }}>
          A part-time receptionist in Pakistan costs <strong style={{ color: P.text }}>Rs. 18,000–25,000/month</strong> and
          only works 8 hours. Sara works 24/7 for a fraction of that cost.
        </p>

        <p style={{ color: P.gray, fontSize: 14, maxWidth: 420, margin: '0 auto 36px', lineHeight: 1.5 }}>
          Prices in PKR · No credit card · Pay via bank transfer, Easypaisa, or JazzCash
        </p>

        {/* Annual toggle */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12 }}>
          <span style={{ fontSize: 14, color: P.textMuted, fontWeight: !annual ? 700 : 400 }}>Monthly</span>
          <button onClick={() => setAnnual(v => !v)} style={{
            width: 52, height: 28, borderRadius: 14,
            background: annual ? P.emerald : P.surfaceBorder,
            border: 'none', cursor: 'pointer', position: 'relative',
            transition: 'background .2s',
          }}>
            <span style={{
              position: 'absolute', top: 3, left: annual ? 27 : 3,
              width: 22, height: 22, borderRadius: '50%', background: '#fff',
              transition: 'left .2s',
            }} />
          </button>
          <span style={{ fontSize: 14, color: P.textMuted, fontWeight: annual ? 700 : 400 }}>
            Annual{' '}
            <span style={{ background: '#10B981', color: '#fff', borderRadius: 10, padding: '1px 7px', fontSize: 11, fontWeight: 700 }}>
              Save 20%
            </span>
          </span>
        </div>
      </section>

      {/* ── PLANS ─────────────────────────────────────────────────────────── */}
      <section style={{ padding: '0 24px 80px', maxWidth: 860, margin: '0 auto' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 24 }}>
          {PLANS.map(plan => {
            const price = annual ? plan.priceAnnual : plan.priceMonthly
            const old = annual ? Math.round(plan.oldPrice * 0.8) : plan.oldPrice
            return (
              <div key={plan.id} style={{
                background: plan.highlight ? P.emeraldDeep : P.surface,
                border: plan.highlight ? 'none' : `1px solid ${P.surfaceBorder}`,
                borderRadius: 20, padding: '36px 28px',
                position: 'relative',
                boxShadow: plan.highlight
                  ? `0 20px 48px rgba(16,185,129,0.25)`
                  : isDark ? '0 2px 12px rgba(0,0,0,0.3)' : '0 2px 12px rgba(0,0,0,0.05)',
                transform: plan.highlight ? 'scale(1.02)' : 'scale(1)',
                transition: 'transform .2s',
              }}>
                {plan.badge && (
                  <div style={{
                    position: 'absolute', top: -12, left: '50%', transform: 'translateX(-50%)',
                    background: '#F59E0B', color: '#fff',
                    borderRadius: 20, padding: '4px 16px', fontSize: 12, fontWeight: 700, whiteSpace: 'nowrap',
                  }}>
                    {plan.badge}
                  </div>
                )}

                <p style={{ fontSize: 13, fontWeight: 700, color: plan.highlight ? 'rgba(255,255,255,0.6)' : P.textMuted, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8 }}>
                  {plan.name}
                </p>

                <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginBottom: 4 }}>
                  <span style={{ fontSize: 36, fontWeight: 800, color: plan.highlight ? '#fff' : P.text, lineHeight: 1 }}>
                    {fmt(price)}
                  </span>
                  <span style={{ fontSize: 14, color: plan.highlight ? 'rgba(255,255,255,0.6)' : P.textMuted }}>
                    {annual ? '/mo, billed annually' : '/month'}
                  </span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                  <span style={{ fontSize: 13, color: plan.highlight ? 'rgba(255,255,255,0.4)' : P.gray, textDecoration: 'line-through' }}>
                    {fmt(old)}
                  </span>
                  <span style={{ fontSize: 11, background: '#10B981', color: '#fff', borderRadius: 8, padding: '1px 7px', fontWeight: 700 }}>50% OFF</span>
                </div>

                <p style={{ fontSize: 12, color: plan.highlight ? 'rgba(255,255,255,0.5)' : P.gray, marginBottom: 4 }}>
                  {plan.callsPerMonth} calls/month
                </p>
                <p style={{ fontSize: 13, color: plan.highlight ? 'rgba(255,255,255,0.75)' : P.textMuted, marginBottom: 24 }}>
                  {plan.tagline}
                </p>

                {(() => {
                  const isPaid = user && user.plan !== 'free'
                  const onThisPlan = user?.plan === plan.id
                  let href = plan.href
                  let label = plan.cta
                  if (onThisPlan) { href = '/billing'; label = 'You\'re on ' + plan.name + ' ✓' }
                  else if (user && isPaid) { href = '/billing'; label = 'Switch to ' + plan.name + ' →' }
                  else if (user) { href = plan.href; label = plan.cta }
                  return (
                    <Link href={href} style={{
                      display: 'block', textAlign: 'center',
                      padding: '13px', borderRadius: 10,
                      fontSize: 15, fontWeight: 700,
                      background: onThisPlan ? (plan.highlight ? 'rgba(255,255,255,0.15)' : P.mintLt) : (plan.highlight ? '#fff' : P.emerald),
                      color: onThisPlan ? (plan.highlight ? '#fff' : P.emeraldDeep) : (plan.highlight ? P.emeraldDeep : '#fff'),
                      marginBottom: 28,
                      boxShadow: !plan.highlight ? `0 6px 18px ${P.emerald}44` : '0 4px 12px rgba(255,255,255,0.2)',
                      transition: 'transform .15s',
                      cursor: onThisPlan ? 'default' : 'pointer',
                    }}
                      onMouseEnter={e => { if (!onThisPlan) { e.currentTarget.style.transform = 'translateY(-1px)' } }}
                      onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)' }}
                    >
                      {label} {!onThisPlan && '→'}
                    </Link>
                  )
                })()}

                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {plan.features.map(f => (
                    <div key={f} style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                      <span style={{ color: plan.highlight ? P.emeraldLt : P.emerald, fontSize: 16, flexShrink: 0, marginTop: 1 }}>✓</span>
                      <span style={{ fontSize: 14, color: plan.highlight ? 'rgba(255,255,255,0.9)' : P.text, lineHeight: 1.4 }}>{f}</span>
                    </div>
                  ))}
                  {plan.missing.map(f => (
                    <div key={f} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', opacity: 0.4 }}>
                      <span style={{ color: P.textMuted, fontSize: 16, flexShrink: 0, marginTop: 1 }}>✕</span>
                      <span style={{ fontSize: 14, color: P.textMuted, lineHeight: 1.4 }}>{f}</span>
                    </div>
                  ))}
                </div>
              </div>
            )
          })}
        </div>

        {/* Anchor copy */}
        <div style={{
          marginTop: 40, padding: '24px 28px', borderRadius: 16,
          background: isDark ? P.creamDk : P.mintLt,
          border: `1px solid ${P.surfaceBorder}`,
          display: 'flex', gap: 16, alignItems: 'flex-start', flexWrap: 'wrap',
        }}>
          <span style={{ fontSize: 28 }}>💡</span>
          <div>
            <p style={{ fontWeight: 700, color: P.emeraldDeep, marginBottom: 4 }}>Why the Founder's Offer pricing?</p>
            <p style={{ color: P.gray, fontSize: 14, lineHeight: 1.7 }}>
              VoiceIQ is in early access. These prices are locked for the first 50 businesses as a thank-you for
              being early adopters. Once we hit capacity, prices will increase to their standard rate.
              You keep the discounted price as long as you stay subscribed.
            </p>
          </div>
        </div>
      </section>

      {/* ── WHO IS IT FOR ─────────────────────────────────────────────────── */}
      <section style={{ background: isDark ? P.creamDk : P.mintLt, padding: '80px 24px', transition: 'background .3s' }}>
        <div style={{ maxWidth: 960, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: 48 }}>
            <h2 style={{ fontSize: 'clamp(24px, 3.5vw, 36px)', fontWeight: 800, color: P.emeraldDeep, marginBottom: 12 }}>
              Right for Your Business?
            </h2>
            <p style={{ color: P.gray, fontSize: 16, maxWidth: 480, margin: '0 auto' }}>
              VoiceIQ is built for Pakistani SMEs that get phone calls and need a better way to handle them.
            </p>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 24 }}>
            {[
              {
                emoji: '✅', title: 'Great Fit',
                color: P.emeraldDk,
                bg: P.mintLt,
                points: [
                  'Clinic, salon, or shop that misses calls after hours',
                  'Real estate agent who needs to pre-qualify callers',
                  'Restaurant taking reservations by phone',
                  'Business that wants to capture leads automatically',
                  'Owner who is tired of being interrupted by basic FAQ calls',
                ],
              },
              {
                emoji: '⚠️', title: 'Not the Right Fit (Yet)',
                color: '#92400E',
                bg: '#FEF3C7',
                points: [
                  'Businesses that need HIPAA-compliant data handling',
                  'Call centers handling 500+ calls/day (contact us first)',
                  'Businesses requiring live call transfers to human agents',
                  'Complex B2B sales where calls need human negotiation',
                ],
              },
            ].map(card => (
              <div key={card.title} style={{
                background: P.surface, borderRadius: 20, padding: '32px 28px',
                border: `1px solid ${P.surfaceBorder}`,
                boxShadow: isDark ? '0 4px 16px rgba(0,0,0,0.3)' : '0 4px 16px rgba(0,0,0,0.06)',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
                  <span style={{ fontSize: 28 }}>{card.emoji}</span>
                  <h3 style={{ fontSize: 18, fontWeight: 800, color: card.color }}>{card.title}</h3>
                </div>
                {card.points.map(p => (
                  <div key={p} style={{ display: 'flex', gap: 10, marginBottom: 10, alignItems: 'flex-start' }}>
                    <span style={{ color: card.color, fontSize: 15, flexShrink: 0, marginTop: 1 }}>→</span>
                    <span style={{ fontSize: 14, color: P.text, lineHeight: 1.5 }}>{p}</span>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── FAQ ───────────────────────────────────────────────────────────── */}
      <section style={{ padding: '80px 24px', maxWidth: 720, margin: '0 auto' }}>
        <h2 style={{ fontSize: 'clamp(24px, 3.5vw, 36px)', fontWeight: 800, color: P.emeraldDeep, textAlign: 'center', marginBottom: 48 }}>
          Frequently Asked Questions
        </h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {FAQ.map((item, i) => (
            <div key={i} style={{
              background: P.surface, border: `1px solid ${P.surfaceBorder}`,
              borderRadius: 14, overflow: 'hidden', transition: 'background .3s',
            }}>
              <button
                onClick={() => setOpenFaq(openFaq === i ? null : i)}
                style={{
                  width: '100%', padding: '18px 20px',
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  background: 'none', border: 'none', cursor: 'pointer',
                  textAlign: 'left', gap: 12,
                }}
              >
                <span style={{ fontSize: 15, fontWeight: 600, color: P.text, lineHeight: 1.4 }}>{item.q}</span>
                <span style={{
                  fontSize: 18, color: P.emeraldDk, flexShrink: 0,
                  transform: openFaq === i ? 'rotate(45deg)' : 'none',
                  transition: 'transform .2s',
                }}>+</span>
              </button>
              {openFaq === i && (
                <div style={{ padding: '0 20px 18px', animation: 'fadeInUp .2s ease' }}>
                  <p style={{ fontSize: 14, color: P.textMuted, lineHeight: 1.7 }}>{item.a}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* ── BOTTOM CTA ────────────────────────────────────────────────────── */}
      <section style={{
        background: `linear-gradient(135deg, ${P.emeraldDeep}, ${P.emeraldDk})`,
        padding: '72px 24px', textAlign: 'center',
      }}>
        <h2 style={{ fontSize: 'clamp(24px, 4vw, 40px)', fontWeight: 800, color: '#fff', marginBottom: 12 }}>
          Start Free. Upgrade When Ready.
        </h2>
        <p style={{ color: 'rgba(255,255,255,0.75)', fontSize: 16, marginBottom: 12 }}>
          No credit card. No commitment. Muhaddas personally onboards the first 50 businesses.
        </p>
        <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: 14, marginBottom: 36 }}>
          Payment via bank transfer · Easypaisa · JazzCash — no international card needed.
        </p>
        <div style={{ display: 'flex', gap: 14, justifyContent: 'center', flexWrap: 'wrap' }}>
          <Link href="/setup" style={{ padding: '14px 36px', background: '#fff', color: P.emeraldDeep, borderRadius: 12, fontWeight: 700, fontSize: 15 }}>
            Start Free Setup →
          </Link>
          <a
            href="https://wa.me/923001234567?text=Hi%20Muhaddas%2C%20I%20want%20to%20set%20up%20VoiceIQ"
            target="_blank" rel="noreferrer"
            style={{ padding: '14px 36px', background: '#25D366', color: '#fff', borderRadius: 12, fontWeight: 700, fontSize: 15, display: 'inline-flex', alignItems: 'center', gap: 8 }}
          >
            💬 WhatsApp Muhaddas
          </a>
        </div>
        <p style={{ color: 'rgba(255,255,255,0.45)', fontSize: 13, marginTop: 20 }}>
          No credit card · No lock-in · Cancel anytime
        </p>
      </section>

      <div style={{ background: P.emeraldDeep, padding: '20px 24px', textAlign: 'center', borderTop: '1px solid rgba(255,255,255,0.1)' }}>
        <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: 13 }}>
          © 2025 VoiceIQ · All prices in PKR · Built in Pakistan 🇵🇰 by Muhammad Muhaddas
        </p>
      </div>
    </div>
  )
}
