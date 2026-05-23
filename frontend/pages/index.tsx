import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import Head from 'next/head'
import ElectricCanvas from '../components/ElectricCanvas'
import Navbar from '../components/Navbar'
import { useTheme } from '../lib/theme'

const SERVICES = [
  { icon: '📞', title: '24/7 AI Receptionist',  desc: 'Never miss a customer call — your AI agent answers day, night, and on holidays with zero wait time.' },
  { icon: '🗣️', title: 'Urdu + English',         desc: 'Understands natural Urdu, English, and Pakistani code-switching. Responds the way your customers speak.' },
  { icon: '🔥', title: 'Smart Lead Scoring',     desc: 'Every caller is automatically rated HOT, WARM, or COLD. Follow up on the right people first.' },
  { icon: '📅', title: 'Appointment Booking',    desc: 'Collects name, phone, and preferred time — logs the appointment instantly without you lifting a finger.' },
  { icon: '📄', title: 'Business Knowledge',     desc: 'Upload your FAQs, price list, or menu. The agent answers only from your documents — never guesses.' },
  { icon: '📊', title: 'Call Analytics',         desc: 'Full transcripts, lead reports, duration tracking, and CSV export so you always know what customers want.' },
]

const HONEST_STATS = [
  { value: '< 500ms', label: 'AI Response Time' },
  { value: '24/7',    label: 'Always Available'  },
  { value: '2',       label: 'Languages'         },
  { value: 'Free',    label: 'To Get Started'    },
]

const HOW_IT_WORKS = [
  {
    step: '01', icon: '📲',
    title: 'Customer Calls Your Number',
    desc: 'Your customer dials your existing mobile or landline. You set up call forwarding once on your carrier — no new number, no hardware, no IT person needed.',
    tag: 'Works with any Pakistani number',
  },
  {
    step: '02', icon: '🤖',
    title: 'Sara Answers in Urdu or English',
    desc: 'Within milliseconds, Sara greets the caller by your business name, answers questions from your uploaded info, and books appointments — exactly like a trained receptionist.',
    tag: 'Groq AI — sub-500ms response',
  },
  {
    step: '03', icon: '📋',
    title: 'You Get a Full Call Report',
    desc: 'After every call, your dashboard shows the full transcript, caller intent, lead score (HOT / WARM / COLD), and any appointment booked. Nothing falls through the cracks.',
    tag: 'Instant dashboard update',
  },
]

const ICPS = [
  { icon: '🦷', title: 'Clinics & Hospitals',   desc: 'Patient booking, doctor timings, fee inquiries — answered 24/7, even after hours.' },
  { icon: '💇', title: 'Salons & Spas',          desc: 'Slot booking, service pricing — lets your staff focus on clients, not the phone.' },
  { icon: '🏠', title: 'Real Estate Agents',     desc: 'Property inquiries, viewing scheduling, buyer pre-qualification before you call back.' },
  { icon: '🍽️', title: 'Restaurants & Cafes',   desc: 'Reservations, delivery inquiries, menu questions — never lose a customer during peak hours.' },
  { icon: '📚', title: 'Coaching Centers',       desc: 'Admissions, fee structure, batch timings — handle the volume without hiring extra staff.' },
]

const TRUST_POINTS = [
  { icon: '🔒', label: 'Data Encrypted in Transit',    sub: 'All calls and transcripts use industry-standard TLS encryption.' },
  { icon: '🗄️', label: 'Your Data Stays Private',     sub: 'We never sell or share your call data. Only you can see your transcripts.' },
  { icon: '🚫', label: 'Not HIPAA Certified (Yet)',    sub: 'Suitable for general appointment booking. Not intended for storing sensitive clinical records.' },
  { icon: '🇵🇰', label: 'Local Builder, Local Support', sub: 'Built by a Pakistani developer. WhatsApp support. No offshore ticket queues.' },
]

const PHONE_LINES = [
  'As-salamu alaykum! Main Sara hoon...',
  'Aaj appointment available hai...',
  'Kya aap ka naam bata sakte hain?',
  'Appointment book ho gayi! ✓',
]

export default function Home() {
  const { isDark, P } = useTheme()
  const [phoneLine, setPhoneLine] = useState(0)
  const [contact, setContact] = useState({ name: '', business: '', phone: '', email: '', message: '' })
  const [contactSent, setContactSent] = useState(false)
  const [sending, setSending] = useState(false)

  useEffect(() => {
    const t = setInterval(() => setPhoneLine(l => (l + 1) % PHONE_LINES.length), 2200)
    return () => clearInterval(t)
  }, [])

  const handleContact = useCallback(async (e: React.FormEvent) => {
    e.preventDefault()
    setSending(true)
    try {
      await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'}/api/contact`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(contact),
      })
    } catch {}
    setContactSent(true)
    setSending(false)
  }, [contact])

  const field = (k: keyof typeof contact) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setContact(f => ({ ...f, [k]: e.target.value }))

  const inputSt: React.CSSProperties = {
    width: '100%', padding: '13px 16px',
    border: `1.5px solid ${P.surfaceBorder}`, borderRadius: 10,
    fontSize: 15, background: P.surface, outline: 'none',
    color: P.text, fontFamily: 'inherit', transition: 'border-color .2s',
  }

  return (
    <div style={{ background: P.bg, overflowX: 'hidden', transition: 'background .3s' }}>
      <Head><title>VoiceIQ – Pakistan's AI Receptionist</title></Head>
      <Navbar transparent />

      {/* ── HERO ────────────────────────────────────────────────────────────── */}
      <section style={{
        minHeight: '100vh', display: 'flex', alignItems: 'center',
        padding: '100px 32px 80px', position: 'relative', overflow: 'hidden',
        background: isDark
          ? `radial-gradient(ellipse 80% 60% at 70% 50%, #022C22 0%, #0D1117 65%)`
          : `radial-gradient(ellipse 80% 60% at 70% 50%, ${P.mint} 0%, ${P.cream} 65%)`,
      }}>
        <ElectricCanvas isDark={isDark} />

        <div style={{ maxWidth: 1200, margin: '0 auto', width: '100%', display: 'flex', alignItems: 'center', gap: 64, flexWrap: 'wrap', position: 'relative', zIndex: 1 }}>
          <div style={{ flex: '1 1 380px', animation: 'fadeInUp .7s ease both' }}>
            <div style={{
              display: 'inline-flex', alignItems: 'center', gap: 8,
              background: P.mint, color: P.emeraldDeep,
              borderRadius: 20, padding: '6px 16px', fontSize: 13, fontWeight: 700,
              marginBottom: 28, border: `1px solid ${P.emerald}33`,
            }}>
              🇵🇰 Built for Pakistani Businesses
            </div>

            <h1 style={{
              fontSize: 'clamp(34px, 5vw, 58px)', fontWeight: 800, lineHeight: 1.1,
              color: P.emeraldDeep, marginBottom: 20, letterSpacing: -1,
            }}>
              Stop Losing Customers<br />to{' '}
              <span style={{
                background: `linear-gradient(135deg, ${P.emerald}, ${P.emeraldDk})`,
                WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
              }}>Missed Calls</span>
            </h1>

            <p style={{ fontSize: 18, color: P.mid, lineHeight: 1.7, marginBottom: 12, maxWidth: 500 }}>
              VoiceIQ puts an AI receptionist on your phone line — answers in <strong>Urdu and English</strong>,
              books appointments, scores leads, and sends you a full report after every call.
            </p>
            <p style={{ fontSize: 14, color: P.gray, lineHeight: 1.6, marginBottom: 36, maxWidth: 480 }}>
              No new phone number. No app for your customers. Forward your existing number and go live in 10 minutes.
            </p>

            <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', marginBottom: 44 }}>
              <a href="/call/city-dental" style={{
                padding: '15px 36px', background: P.emerald, color: '#fff',
                borderRadius: 12, fontWeight: 700, fontSize: 16,
                boxShadow: `0 8px 24px ${P.emerald}44`,
                display: 'inline-flex', alignItems: 'center', gap: 8,
              }}>
                🎙️ Hear Sara Answer Now
              </a>
              <Link href="/setup" style={{
                padding: '15px 36px', background: 'transparent', color: P.emeraldDeep,
                borderRadius: 12, fontWeight: 700, fontSize: 16,
                border: `2px solid ${P.emerald}`,
                display: 'inline-flex', alignItems: 'center', gap: 8,
              }}>
                Start Free Setup →
              </Link>
            </div>

            <div style={{ display: 'flex', gap: 28, flexWrap: 'wrap' }}>
              {['No credit card required', 'Live in 10 minutes', 'Free to start'].map(t => (
                <span key={t} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: P.gray }}>
                  <span style={{ color: P.emerald, fontSize: 16 }}>✓</span> {t}
                </span>
              ))}
            </div>
          </div>

          {/* Phone mockup */}
          <div style={{ flex: '0 0 auto', animation: 'fadeInUp .9s ease both', position: 'relative', zIndex: 1 }}>
            <div className="float" style={{
              width: 260, background: isDark ? '#1C2128' : '#111827', borderRadius: 36,
              padding: '10px 6px', boxShadow: '0 40px 80px rgba(6,95,70,0.25)',
              margin: '0 auto',
            }}>
              <div style={{ width: 60, height: 6, background: '#374151', borderRadius: 3, margin: '6px auto 12px' }} />
              <div style={{ background: P.mintLt, borderRadius: 26, padding: '24px 20px', minHeight: 380 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: P.gray, marginBottom: 20 }}>
                  <span>9:41</span><span>●●●</span>
                </div>
                <div style={{ textAlign: 'center', marginBottom: 24 }}>
                  <div style={{
                    width: 64, height: 64, borderRadius: '50%',
                    background: `linear-gradient(135deg, ${P.emerald}, ${P.emeraldDeep})`,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 26, margin: '0 auto 10px',
                    boxShadow: `0 0 0 8px ${P.mint}`,
                  }}>🦷</div>
                  <p style={{ fontWeight: 700, fontSize: 16, color: P.dark }}>City Dental Clinic</p>
                  <p style={{ fontSize: 12, color: P.emerald, fontWeight: 600 }}>Sara — AI Receptionist</p>
                </div>
                <div style={{
                  background: isDark ? '#1F2937' : '#fff', borderRadius: 12, padding: '10px 14px', marginBottom: 14,
                  boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                    <div style={{ width: 8, height: 8, borderRadius: '50%', background: P.emerald, animation: 'pulse 1.2s ease-in-out infinite' }} />
                    <span style={{ fontSize: 11, fontWeight: 600, color: P.emerald }}>LIVE CALL</span>
                  </div>
                  <p style={{ fontSize: 13, color: P.mid, lineHeight: 1.5, minHeight: 36 }}>
                    {PHONE_LINES[phoneLine]}
                    <span style={{ animation: 'blink 1s infinite', display: 'inline-block', marginLeft: 2 }}>|</span>
                  </p>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  {[['🔥', 'HOT Lead'], ['📅', 'Booked']].map(([ic, lb]) => (
                    <div key={lb} style={{
                      flex: 1, background: isDark ? '#1F2937' : '#fff', borderRadius: 10, padding: '8px 10px',
                      textAlign: 'center', boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
                    }}>
                      <div style={{ fontSize: 18 }}>{ic}</div>
                      <div style={{ fontSize: 11, color: P.gray, fontWeight: 600 }}>{lb}</div>
                    </div>
                  ))}
                </div>
                <div style={{
                  width: 52, height: 52, borderRadius: '50%', background: '#DC2626',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 22, margin: '20px auto 0', cursor: 'pointer',
                }}>📵</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── STATS BAR — verifiable claims only ──────────────────────────────── */}
      <section style={{ background: P.emeraldDeep, padding: '36px 32px' }}>
        <div style={{
          maxWidth: 960, margin: '0 auto',
          display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 24,
        }}>
          {HONEST_STATS.map(s => (
            <div key={s.label} style={{ textAlign: 'center' }}>
              <p style={{ fontSize: 32, fontWeight: 800, color: P.emeraldLt, lineHeight: 1 }}>{s.value}</p>
              <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.65)', marginTop: 4, fontWeight: 500 }}>{s.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── HOW IT WORKS ─────────────────────────────────────────────────────── */}
      <section id="how-it-works" style={{ background: P.bg, padding: '96px 32px', transition: 'background .3s' }}>
        <div style={{ maxWidth: 1100, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: 64 }}>
            <span style={{ background: P.mint, color: P.emeraldDeep, borderRadius: 20, padding: '5px 16px', fontSize: 13, fontWeight: 700 }}>Simple Setup</span>
            <h2 style={{ fontSize: 'clamp(28px, 4vw, 42px)', fontWeight: 800, color: P.emeraldDeep, marginTop: 16, marginBottom: 12 }}>
              How Does the Call Actually Reach Sara?
            </h2>
            <p style={{ color: P.gray, fontSize: 16, maxWidth: 560, margin: '0 auto', lineHeight: 1.6 }}>
              No technical knowledge needed. Here's exactly what happens when a customer calls your business.
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 28 }}>
            {HOW_IT_WORKS.map((item, i) => (
              <div key={item.step} style={{
                background: P.surface, borderRadius: 20, padding: '36px 28px',
                border: `1px solid ${P.surfaceBorder}`,
                boxShadow: '0 2px 12px rgba(16,185,129,0.06)',
                position: 'relative', overflow: 'hidden',
                animation: `fadeInUp .5s ${i * 0.1}s ease both`,
                transition: 'background .3s',
              }}>
                <div style={{
                  position: 'absolute', top: 16, right: 20,
                  fontSize: 56, fontWeight: 900, color: P.mint,
                  lineHeight: 1, opacity: 0.5, fontFamily: 'monospace',
                }}>{item.step}</div>
                <div style={{
                  width: 56, height: 56, borderRadius: 16,
                  background: P.mintLt, display: 'flex', alignItems: 'center',
                  justifyContent: 'center', fontSize: 28, marginBottom: 20,
                }}>{item.icon}</div>
                <h3 style={{ fontWeight: 700, fontSize: 18, color: P.emeraldDeep, marginBottom: 10 }}>{item.title}</h3>
                <p style={{ color: P.gray, fontSize: 14, lineHeight: 1.7, marginBottom: 16 }}>{item.desc}</p>
                <div style={{
                  display: 'inline-flex', alignItems: 'center', gap: 6,
                  background: P.mintLt, color: P.emeraldDeep,
                  borderRadius: 8, padding: '5px 12px', fontSize: 12, fontWeight: 600,
                }}>
                  <span style={{ color: P.emerald, fontSize: 9 }}>●</span> {item.tag}
                </div>
              </div>
            ))}
          </div>

          <div style={{ textAlign: 'center', marginTop: 44 }}>
            <p style={{ color: P.gray, fontSize: 14, marginBottom: 18 }}>
              Need help with call forwarding setup? We'll walk you through it on WhatsApp in 2 minutes.
            </p>
            <a
              href="https://wa.me/923001234567?text=Hi%20Muhaddas%2C%20I%20need%20help%20setting%20up%20VoiceIQ%20call%20forwarding"
              target="_blank" rel="noreferrer"
              style={{
                display: 'inline-flex', alignItems: 'center', gap: 8,
                background: '#25D366', color: '#fff',
                borderRadius: 10, padding: '12px 28px', fontWeight: 700, fontSize: 15,
                boxShadow: '0 4px 14px rgba(37,211,102,0.3)',
              }}
            >
              💬 Get Setup Help on WhatsApp
            </a>
          </div>
        </div>
      </section>

      {/* ── SERVICES ────────────────────────────────────────────────────────── */}
      <section id="services" style={{ background: isDark ? P.creamDk : P.mintLt, padding: '96px 32px', transition: 'background .3s' }}>
        <div style={{ maxWidth: 1100, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: 60 }}>
            <span style={{ background: P.mint, color: P.emeraldDeep, borderRadius: 20, padding: '5px 16px', fontSize: 13, fontWeight: 700 }}>What Sara Can Do</span>
            <h2 style={{ fontSize: 'clamp(28px, 4vw, 42px)', fontWeight: 800, color: P.emeraldDeep, marginTop: 16, marginBottom: 12 }}>
              One AI. Every Job a Receptionist Does.
            </h2>
            <p style={{ color: P.gray, fontSize: 16, maxWidth: 520, margin: '0 auto', lineHeight: 1.6 }}>
              From the first hello to the booked appointment — Sara handles it all so you can focus on running your business.
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 24 }}>
            {SERVICES.map((svc, i) => (
              <div key={svc.title} style={{
                background: P.surface, borderRadius: 18, padding: '28px 28px',
                boxShadow: '0 2px 12px rgba(16,185,129,0.06)',
                border: `1px solid ${P.surfaceBorder}`,
                animation: `fadeInUp .5s ${i * 0.07}s ease both`,
                transition: 'transform .25s, box-shadow .25s, background .3s',
              }}
                onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-4px)'; e.currentTarget.style.boxShadow = `0 12px 32px rgba(16,185,129,0.14)` }}
                onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 2px 12px rgba(16,185,129,0.06)' }}
              >
                <div style={{
                  width: 52, height: 52, borderRadius: 14,
                  background: P.mintLt, display: 'flex', alignItems: 'center',
                  justifyContent: 'center', fontSize: 26, marginBottom: 18,
                }}>{svc.icon}</div>
                <h3 style={{ fontWeight: 700, fontSize: 18, color: P.emeraldDeep, marginBottom: 10 }}>{svc.title}</h3>
                <p style={{ color: P.gray, fontSize: 14, lineHeight: 1.65 }}>{svc.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── WHO IS THIS FOR (ICP) ───────────────────────────────────────────── */}
      <section id="who-its-for" style={{ background: P.bg, padding: '96px 32px', transition: 'background .3s' }}>
        <div style={{ maxWidth: 1100, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: 56 }}>
            <span style={{ background: P.mint, color: P.emeraldDeep, borderRadius: 20, padding: '5px 16px', fontSize: 13, fontWeight: 700 }}>Is This For Me?</span>
            <h2 style={{ fontSize: 'clamp(26px, 4vw, 40px)', fontWeight: 800, color: P.emeraldDeep, marginTop: 16, marginBottom: 12 }}>
              VoiceIQ Works Best For
            </h2>
            <p style={{ color: P.gray, fontSize: 16, maxWidth: 500, margin: '0 auto', lineHeight: 1.6 }}>
              If your business gets phone calls and you're tired of missing them — or paying staff just to answer them — this is for you.
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 20 }}>
            {ICPS.map((icp, i) => (
              <div key={icp.title} style={{
                background: P.surface, borderRadius: 16, padding: '28px 22px',
                border: `1px solid ${P.surfaceBorder}`,
                boxShadow: '0 2px 12px rgba(16,185,129,0.06)',
                textAlign: 'center',
                animation: `fadeInUp .5s ${i * 0.07}s ease both`,
                transition: 'transform .25s, box-shadow .25s, background .3s',
              }}
                onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-4px)'; e.currentTarget.style.boxShadow = `0 12px 32px rgba(16,185,129,0.12)` }}
                onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 2px 12px rgba(16,185,129,0.06)' }}
              >
                <div style={{ fontSize: 40, marginBottom: 14 }}>{icp.icon}</div>
                <h3 style={{ fontWeight: 700, fontSize: 15, color: P.emeraldDeep, marginBottom: 8 }}>{icp.title}</h3>
                <p style={{ color: P.gray, fontSize: 13, lineHeight: 1.6 }}>{icp.desc}</p>
              </div>
            ))}
          </div>

          <p style={{ textAlign: 'center', color: P.gray, fontSize: 14, marginTop: 36 }}>
            Not in this list?{' '}
            <Link href="/setup" style={{ color: P.emeraldDk, fontWeight: 700 }}>Try a free setup</Link>
            {' '}— Sara works for any business that takes customer calls.
          </p>
        </div>
      </section>

      {/* ── PRICING TEASER (PKR, 2-tier Founder's Offer) ─────────────────────── */}
      <section id="pricing" style={{ background: isDark ? P.creamDk : P.mintLt, padding: '96px 32px', transition: 'background .3s' }}>
        <div style={{ maxWidth: 880, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: 56 }}>
            <span style={{
              display: 'inline-block',
              background: '#FEF3C7', color: '#92400E',
              borderRadius: 20, padding: '5px 16px', fontSize: 13, fontWeight: 700,
              border: '1px solid #FDE68A', marginBottom: 16,
            }}>
              Founder's Offer — Limited Time
            </span>
            <h2 style={{ fontSize: 'clamp(26px, 4vw, 40px)', fontWeight: 800, color: P.emeraldDeep, marginBottom: 12 }}>
              Less Than a Part-Time Receptionist
            </h2>
            <p style={{ color: P.gray, fontSize: 16, maxWidth: 540, margin: '0 auto', lineHeight: 1.6 }}>
              A part-time receptionist in Lahore costs Rs. 18,000–25,000/month. Sara works 24/7 for a fraction of that — and never calls in sick.
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 24 }}>
            {[
              {
                name: 'Starter',
                price: 'Rs. 3,499', period: '/month', oldPrice: 'Rs. 6,999',
                calls: '60 calls/month (~2 calls/day)',
                tagline: 'Perfect for clinics, salons & small shops',
                highlight: false,
                features: [
                  '60 inbound calls/month',
                  'Urdu + English support',
                  'HOT / WARM / COLD lead scoring',
                  'Full call transcripts',
                  'Appointment booking',
                  'WhatsApp summary reports',
                  '1 business profile',
                  'Email + WhatsApp support',
                ],
                cta: 'Start Free Setup', href: '/setup',
              },
              {
                name: 'Growth',
                price: 'Rs. 8,999', period: '/month', oldPrice: 'Rs. 17,999',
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
                cta: 'Start Growth Setup', href: '/setup?plan=growth',
              },
            ].map(plan => (
              <div key={plan.name} style={{
                background: plan.highlight ? P.emeraldDeep : P.surface,
                borderRadius: 20, padding: '36px 28px',
                border: plan.highlight ? 'none' : `1px solid ${P.surfaceBorder}`,
                boxShadow: plan.highlight ? `0 20px 48px rgba(16,185,129,0.25)` : '0 2px 12px rgba(16,185,129,0.06)',
                transform: plan.highlight ? 'scale(1.02)' : 'scale(1)',
                position: 'relative',
                transition: 'background .3s',
              }}>
                {plan.highlight && (
                  <div style={{
                    position: 'absolute', top: -12, left: '50%', transform: 'translateX(-50%)',
                    background: '#F59E0B', color: '#fff',
                    borderRadius: 20, padding: '4px 16px', fontSize: 12, fontWeight: 700, whiteSpace: 'nowrap',
                  }}>Most Popular</div>
                )}
                <p style={{ fontSize: 13, fontWeight: 700, color: plan.highlight ? 'rgba(255,255,255,0.6)' : P.gray, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8 }}>
                  {plan.name}
                </p>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginBottom: 4 }}>
                  <span style={{ fontSize: 36, fontWeight: 800, color: plan.highlight ? '#fff' : P.emeraldDeep, lineHeight: 1 }}>{plan.price}</span>
                  <span style={{ fontSize: 14, color: plan.highlight ? 'rgba(255,255,255,0.6)' : P.gray }}>{plan.period}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                  <span style={{ fontSize: 13, color: plan.highlight ? 'rgba(255,255,255,0.4)' : P.gray, textDecoration: 'line-through' }}>{plan.oldPrice}</span>
                  <span style={{ fontSize: 11, background: '#10B981', color: '#fff', borderRadius: 8, padding: '1px 7px', fontWeight: 700 }}>50% OFF</span>
                </div>
                <p style={{ fontSize: 12, color: plan.highlight ? 'rgba(255,255,255,0.5)' : P.gray, marginBottom: 4 }}>{plan.calls}</p>
                <p style={{ fontSize: 13, color: plan.highlight ? 'rgba(255,255,255,0.75)' : P.mid, marginBottom: 24 }}>{plan.tagline}</p>
                <Link href={plan.href} style={{
                  display: 'block', textAlign: 'center', padding: '13px', borderRadius: 10,
                  fontSize: 15, fontWeight: 700, marginBottom: 24,
                  background: plan.highlight ? '#fff' : P.emerald,
                  color: plan.highlight ? P.emeraldDeep : '#fff',
                  boxShadow: plan.highlight ? '0 4px 12px rgba(255,255,255,0.2)' : `0 6px 18px ${P.emerald}44`,
                }}>
                  {plan.cta} →
                </Link>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {plan.features.map(f => (
                    <div key={f} style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                      <span style={{ color: plan.highlight ? P.emeraldLt : P.emerald, fontSize: 15, flexShrink: 0, marginTop: 1 }}>✓</span>
                      <span style={{ fontSize: 14, color: plan.highlight ? 'rgba(255,255,255,0.9)' : P.text, lineHeight: 1.4 }}>{f}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <p style={{ textAlign: 'center', color: P.gray, fontSize: 13, marginTop: 28 }}>
            Try free first — no credit card.{' '}
            <Link href="/pricing" style={{ color: P.emeraldDk, fontWeight: 700 }}>See full pricing details →</Link>
          </p>
        </div>
      </section>

      {/* ── ABOUT + FOUNDER'S NOTE ───────────────────────────────────────────── */}
      <section id="about" style={{ background: P.bg, padding: '96px 32px', transition: 'background .3s' }}>
        <div style={{ maxWidth: 1100, margin: '0 auto', display: 'flex', gap: 72, flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ flex: '1 1 340px', animation: 'slideInLeft .6s ease both' }}>
            <span style={{ background: P.mint, color: P.emeraldDeep, borderRadius: 20, padding: '5px 16px', fontSize: 13, fontWeight: 700 }}>About VoiceIQ</span>
            <h2 style={{ fontSize: 'clamp(26px, 3.5vw, 40px)', fontWeight: 800, color: P.emeraldDeep, margin: '16px 0 20px', lineHeight: 1.2 }}>
              Built for Pakistani Businesses,<br />by a Pakistani Builder
            </h2>
            <p style={{ color: P.mid, fontSize: 15, lineHeight: 1.75, marginBottom: 20 }}>
              VoiceIQ was created by <strong>Muhammad Muhaddas</strong>, the developer behind maiku.app.
              After watching local businesses in Lahore, Karachi, and Islamabad lose customers to unanswered
              calls — especially after hours — he built an AI receptionist that speaks the way Pakistanis
              actually talk.
            </p>
            <p style={{ color: P.mid, fontSize: 15, lineHeight: 1.75, marginBottom: 36 }}>
              This is an early product. It's live, it works, and the founder is personally onboarding the
              first businesses via WhatsApp. If something breaks, you get a direct message — not a ticket number.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {[
                { icon: '🏆', label: "Pakistan's First AI Voice Receptionist" },
                { icon: '👨‍💻', label: 'Built by the maker of maiku.app' },
                { icon: '⚡', label: 'Live in Under 10 Minutes' },
                { icon: '🆓', label: 'Free to Get Started' },
              ].map(b => (
                <div key={b.label} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{
                    width: 38, height: 38, borderRadius: 10,
                    background: P.mintLt, display: 'flex', alignItems: 'center',
                    justifyContent: 'center', fontSize: 18, flexShrink: 0,
                  }}>{b.icon}</div>
                  <span style={{ fontSize: 15, fontWeight: 600, color: P.emeraldDeep }}>{b.label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Founder's note card */}
          <div style={{ flex: '1 1 320px' }}>
            <div style={{
              background: P.surface, borderRadius: 24, padding: '40px 36px',
              border: `1px solid ${P.surfaceBorder}`,
              boxShadow: '0 8px 40px rgba(16,185,129,0.10)',
              transition: 'background .3s',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 24 }}>
                <div style={{
                  width: 60, height: 60, borderRadius: '50%',
                  background: `linear-gradient(135deg, ${P.emerald}, ${P.emeraldDeep})`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: '#fff', fontWeight: 800, fontSize: 22, flexShrink: 0,
                }}>M</div>
                <div>
                  <p style={{ fontWeight: 700, fontSize: 16, color: P.text }}>Muhammad Muhaddas</p>
                  <p style={{ fontSize: 13, color: P.gray }}>Founder, VoiceIQ · maker of maiku.app</p>
                </div>
              </div>
              <p style={{ fontSize: 15, color: P.mid, lineHeight: 1.8, marginBottom: 24, fontStyle: 'italic' }}>
                "I'm personally onboarding the first 50 businesses. Message me on WhatsApp with your business
                name and I'll have Sara live on your number within the hour — no forms, no waiting, just us
                getting it done."
              </p>
              <a
                href="https://wa.me/923001234567?text=Hi%20Muhaddas%2C%20I%20want%20to%20set%20up%20VoiceIQ%20for%20my%20business"
                target="_blank" rel="noreferrer"
                style={{
                  display: 'flex', alignItems: 'center', gap: 12,
                  background: '#25D366', color: '#fff',
                  borderRadius: 12, padding: '14px 20px', fontWeight: 700, fontSize: 15,
                  boxShadow: '0 4px 14px rgba(37,211,102,0.3)',
                }}
              >
                <span style={{ fontSize: 22 }}>💬</span>
                <div>
                  <p style={{ fontWeight: 700 }}>WhatsApp Muhaddas Directly</p>
                  <p style={{ fontSize: 12, opacity: 0.85, fontWeight: 400 }}>Personal onboarding · Usually replies in minutes</p>
                </div>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ── SECURITY & HONEST CLAIMS ─────────────────────────────────────────── */}
      <section style={{ background: isDark ? P.creamDk : P.mintLt, padding: '64px 32px', transition: 'background .3s' }}>
        <div style={{ maxWidth: 1100, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: 44 }}>
            <span style={{ background: P.mint, color: P.emeraldDeep, borderRadius: 20, padding: '5px 16px', fontSize: 13, fontWeight: 700 }}>Security & Privacy</span>
            <h2 style={{ fontSize: 'clamp(22px, 3vw, 34px)', fontWeight: 800, color: P.emeraldDeep, marginTop: 16, marginBottom: 8 }}>
              Honest About What We Are (and Aren't)
            </h2>
            <p style={{ color: P.gray, fontSize: 15, maxWidth: 440, margin: '0 auto' }}>
              We believe in being upfront. Here's exactly what you can expect.
            </p>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 20 }}>
            {TRUST_POINTS.map((tp, i) => (
              <div key={tp.label} style={{
                background: P.surface, borderRadius: 16, padding: '24px 22px',
                border: `1px solid ${P.surfaceBorder}`,
                animation: `fadeInUp .4s ${i * 0.08}s ease both`,
                transition: 'background .3s',
              }}>
                <div style={{ fontSize: 28, marginBottom: 12 }}>{tp.icon}</div>
                <p style={{ fontWeight: 700, fontSize: 14, color: P.emeraldDeep, marginBottom: 6 }}>{tp.label}</p>
                <p style={{ fontSize: 13, color: P.gray, lineHeight: 1.6 }}>{tp.sub}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── BOOKING CTA ─────────────────────────────────────────────────────── */}
      <section id="booking" style={{
        background: `linear-gradient(135deg, ${P.emeraldDeep} 0%, ${P.emeraldDk} 100%)`,
        padding: '96px 32px', textAlign: 'center', position: 'relative', overflow: 'hidden',
      }}>
        {[200, 350, 500].map(s => (
          <div key={s} style={{
            position: 'absolute', top: '50%', left: '50%',
            width: s, height: s, borderRadius: '50%',
            border: '1px solid rgba(255,255,255,0.06)',
            transform: 'translate(-50%, -50%)', pointerEvents: 'none',
          }} />
        ))}
        <div style={{ position: 'relative', maxWidth: 640, margin: '0 auto' }}>
          <p style={{ color: P.emeraldLt, fontWeight: 700, fontSize: 14, letterSpacing: 1, marginBottom: 16, textTransform: 'uppercase' }}>
            Your next customer is calling right now
          </p>
          <h2 style={{ fontSize: 'clamp(28px, 4vw, 48px)', fontWeight: 800, color: '#fff', lineHeight: 1.15, marginBottom: 20 }}>
            Hear Sara Answer. Then Decide.
          </h2>
          <p style={{ color: 'rgba(255,255,255,0.75)', fontSize: 17, lineHeight: 1.6, marginBottom: 44 }}>
            Try the live demo right now — no signup, no credit card. Hear exactly how Sara will sound on your
            business line before you commit to anything.
          </p>
          <div style={{ display: 'flex', gap: 16, justifyContent: 'center', flexWrap: 'wrap' }}>
            <a href="/call/city-dental" style={{
              padding: '16px 40px', background: '#fff', color: P.emeraldDeep,
              borderRadius: 12, fontWeight: 700, fontSize: 16,
              boxShadow: '0 8px 24px rgba(0,0,0,0.2)',
              display: 'inline-flex', alignItems: 'center', gap: 8,
            }}>
              🎙️ Hear Sara Answer Now
            </a>
            <Link href="/setup" style={{
              padding: '16px 40px', background: 'transparent', color: '#fff',
              borderRadius: 12, fontWeight: 700, fontSize: 16,
              border: '2px solid rgba(255,255,255,0.35)',
              display: 'inline-flex', alignItems: 'center', gap: 8,
            }}>
              Start Free Setup →
            </Link>
          </div>
          <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: 13, marginTop: 24 }}>
            No credit card · No commitment · Live in 10 minutes
          </p>
        </div>
      </section>

      {/* ── CONTACT ─────────────────────────────────────────────────────────── */}
      <section id="contact" style={{ background: P.bg, padding: '96px 32px', transition: 'background .3s' }}>
        <div style={{ maxWidth: 1100, margin: '0 auto', display: 'flex', gap: 72, flexWrap: 'wrap', alignItems: 'flex-start' }}>
          <div style={{ flex: '1 1 340px' }}>
            <span style={{ background: P.mint, color: P.emeraldDeep, borderRadius: 20, padding: '5px 16px', fontSize: 13, fontWeight: 700 }}>Get in Touch</span>
            <h2 style={{ fontSize: 'clamp(24px, 3vw, 36px)', fontWeight: 800, color: P.emeraldDeep, margin: '16px 0 10px' }}>
              Let's Get Sara Live on Your Line
            </h2>
            <p style={{ color: P.gray, fontSize: 15, marginBottom: 36, lineHeight: 1.6 }}>
              Tell us about your business and we'll have your AI receptionist ready within the hour.
            </p>

            {contactSent ? (
              <div style={{ background: P.mintLt, border: `1px solid ${P.mint}`, borderRadius: 16, padding: '36px 28px', textAlign: 'center' }}>
                <div style={{ fontSize: 52, marginBottom: 16 }}>🎉</div>
                <p style={{ fontWeight: 700, fontSize: 18, color: P.emeraldDeep, marginBottom: 8 }}>Message Received!</p>
                <p style={{ color: P.gray, fontSize: 14 }}>Shukriya! Muhaddas will be in touch within a few hours.</p>
              </div>
            ) : (
              <form onSubmit={handleContact} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14 }}>
                  <div>
                    <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: P.emeraldDeep, marginBottom: 6 }}>Your Name *</label>
                    <input required style={inputSt} placeholder="Muhammad Ali" value={contact.name} onChange={field('name')} />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: P.emeraldDeep, marginBottom: 6 }}>Business Name *</label>
                    <input required style={inputSt} placeholder="City Dental Clinic" value={contact.business} onChange={field('business')} />
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14 }}>
                  <div>
                    <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: P.emeraldDeep, marginBottom: 6 }}>WhatsApp / Phone *</label>
                    <input required style={inputSt} placeholder="0300-1234567" value={contact.phone} onChange={field('phone')} />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: P.emeraldDeep, marginBottom: 6 }}>Email</label>
                    <input style={inputSt} type="email" placeholder="you@example.com" value={contact.email} onChange={field('email')} />
                  </div>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: P.emeraldDeep, marginBottom: 6 }}>Tell us about your business (optional)</label>
                  <textarea
                    style={{ ...inputSt, minHeight: 90, resize: 'vertical' }}
                    placeholder="e.g. Dental clinic in Lahore, ~30 calls/day, need appointment booking in Urdu..."
                    value={contact.message} onChange={field('message')}
                  />
                </div>
                <button
                  type="submit"
                  disabled={sending || !contact.name || !contact.business || !contact.phone}
                  style={{
                    padding: '14px',
                    background: !contact.name || !contact.business || !contact.phone ? P.surfaceBorder : P.emerald,
                    color: !contact.name || !contact.business || !contact.phone ? P.gray : '#fff',
                    border: 'none', borderRadius: 10, fontSize: 15, fontWeight: 700,
                    cursor: 'pointer', transition: 'background .2s',
                  }}
                >
                  {sending ? 'Sending...' : 'Get My Agent Live →'}
                </button>
              </form>
            )}
          </div>

          <div style={{ flex: '1 1 280px', maxWidth: 360 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              <a
                href="https://wa.me/923001234567?text=Hi%20Muhaddas%2C%20I%20want%20to%20set%20up%20VoiceIQ"
                target="_blank" rel="noreferrer"
                style={{
                  display: 'flex', alignItems: 'center', gap: 16,
                  background: '#25D366', borderRadius: 14, padding: '20px 22px',
                  color: '#fff', boxShadow: '0 4px 14px rgba(37,211,102,0.3)',
                  transition: 'transform .2s',
                }}
                onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-2px)'}
                onMouseLeave={e => e.currentTarget.style.transform = 'translateY(0)'}
              >
                <span style={{ fontSize: 30 }}>💬</span>
                <div>
                  <p style={{ fontWeight: 700, fontSize: 15 }}>WhatsApp Muhaddas</p>
                  <p style={{ fontSize: 13, opacity: 0.85 }}>Fastest — personal setup help</p>
                </div>
              </a>

              {[
                { icon: '📧', title: 'Email Us', detail: 'hello@voiceiq.app' },
                { icon: '🕒', title: 'Support Hours', detail: 'Mon–Sat: 9am–8pm\nAI Agent: 24/7 ✓' },
              ].map(item => (
                <div key={item.title} style={{
                  background: P.surface, border: `1px solid ${P.surfaceBorder}`,
                  borderRadius: 14, padding: '20px 22px', transition: 'background .3s',
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
                    <span style={{ fontSize: 22 }}>{item.icon}</span>
                    <p style={{ fontWeight: 700, color: P.emeraldDeep }}>{item.title}</p>
                  </div>
                  <p style={{ fontSize: 13, color: P.gray, paddingLeft: 34, whiteSpace: 'pre-line' }}>{item.detail}</p>
                </div>
              ))}

              <div style={{ background: P.surface, border: `1px solid ${P.surfaceBorder}`, borderRadius: 14, padding: '20px 22px', transition: 'background .3s' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
                  <span style={{ fontSize: 22 }}>📍</span>
                  <p style={{ fontWeight: 700, color: P.emeraldDeep }}>We Serve</p>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, paddingLeft: 34 }}>
                  {['Lahore', 'Karachi', 'Islamabad', 'Rawalpindi', 'Faisalabad', 'All Pakistan'].map(c => (
                    <span key={c} style={{ background: P.mintLt, color: P.emeraldDeep, borderRadius: 6, padding: '3px 10px', fontSize: 12, fontWeight: 600 }}>{c}</span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── FOOTER ──────────────────────────────────────────────────────────── */}
      <footer style={{ background: P.emeraldDeep, padding: '60px 32px 36px', color: 'rgba(255,255,255,0.7)' }}>
        <div style={{ maxWidth: 1100, margin: '0 auto' }}>
          <div style={{ display: 'flex', gap: 48, flexWrap: 'wrap', marginBottom: 48 }}>
            <div style={{ flex: '1 1 240px' }}>
              <p style={{ fontWeight: 800, fontSize: 22, color: '#fff', marginBottom: 12 }}>VoiceIQ</p>
              <p style={{ fontSize: 14, lineHeight: 1.7, maxWidth: 280 }}>
                Pakistan's first AI voice receptionist — answering calls in Urdu and English so you never miss a customer.
              </p>
              <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
                <a href="/call/city-dental" style={{ padding: '9px 20px', background: P.emerald, color: '#fff', borderRadius: 8, fontSize: 13, fontWeight: 700 }}>Try Demo</a>
                <Link href="/setup" style={{ padding: '9px 20px', background: 'rgba(255,255,255,0.1)', color: '#fff', borderRadius: 8, fontSize: 13, fontWeight: 600 }}>Get Started</Link>
              </div>
            </div>
            <div>
              <p style={{ fontWeight: 700, fontSize: 14, color: '#fff', marginBottom: 16, textTransform: 'uppercase', letterSpacing: 0.5 }}>Product</p>
              {([['Try Demo', '/call/city-dental'], ['Start Free Setup', '/setup'], ['Pricing', '/pricing'], ['Dashboard', '/dashboard']] as [string, string][]).map(([l, h]) => (
                <a key={l} href={h} style={{ display: 'block', fontSize: 14, marginBottom: 10, color: 'rgba(255,255,255,0.7)' }}
                  onMouseEnter={e => e.currentTarget.style.color = '#fff'}
                  onMouseLeave={e => e.currentTarget.style.color = 'rgba(255,255,255,0.7)'}>{l}</a>
              ))}
            </div>
            <div>
              <p style={{ fontWeight: 700, fontSize: 14, color: '#fff', marginBottom: 16, textTransform: 'uppercase', letterSpacing: 0.5 }}>Services</p>
              {['AI Receptionist', 'Urdu + English', 'Lead Scoring', 'Appointment Booking', 'Call Analytics'].map(s => (
                <p key={s} style={{ fontSize: 14, marginBottom: 10 }}>{s}</p>
              ))}
            </div>
            <div>
              <p style={{ fontWeight: 700, fontSize: 14, color: '#fff', marginBottom: 16, textTransform: 'uppercase', letterSpacing: 0.5 }}>Contact</p>
              <p style={{ fontSize: 14, marginBottom: 10 }}>hello@voiceiq.app</p>
              <a href="https://wa.me/923001234567" target="_blank" rel="noreferrer" style={{ fontSize: 14, display: 'block', marginBottom: 10, color: 'rgba(255,255,255,0.7)' }}>WhatsApp Muhaddas</a>
              <p style={{ fontSize: 14 }}>Pakistan 🇵🇰</p>
              <p style={{ fontSize: 14, marginTop: 16 }}>
                Built by{' '}
                <a href="https://maiku.app" target="_blank" rel="noreferrer" style={{ color: P.emeraldLt, fontWeight: 600 }}>Muhammad Muhaddas</a>
              </p>
            </div>
          </div>
          <div style={{ borderTop: '1px solid rgba(255,255,255,0.12)', paddingTop: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
            <p style={{ fontSize: 13 }}>© 2025 VoiceIQ. Pakistan's First AI Voice Receptionist.</p>
            <p style={{ fontSize: 13 }}>Urdu + English · Live in 10 min · Built in Pakistan 🇵🇰</p>
          </div>
        </div>
      </footer>
    </div>
  )
}
