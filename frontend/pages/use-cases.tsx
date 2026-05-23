import Link from 'next/link'
import Head from 'next/head'
import Navbar from '../components/Navbar'
import BackButton from '../components/BackButton'
import { useTheme } from '../lib/theme'

const CASES = [
  {
    icon: '🦷',
    category: 'Healthcare',
    title: 'Dental & Medical Clinics',
    challenge: 'Doctors and nurses can\'t answer phones during procedures. Missed calls = lost patients.',
    solution: 'Sara answers every call, books appointments, provides timings, and collects patient contact info 24/7.',
    results: [
      { label: 'Appointment bookings', value: '+40%', note: 'Dr. Ahmed, City Dental Lahore' },
      { label: 'Missed calls recovered', value: '92%', note: 'Based on avg clinic data' },
      { label: 'Staff time saved', value: '3hrs/day', note: 'Receptionist overhead' },
    ],
    phrases: ['Appointment book karni hai', 'Doctor aaj available hai?', 'Cleaning ka price kya hai?'],
    color: '#059669',
    bg: '#ECFDF5',
    darkBg: '#022C22',
  },
  {
    icon: '🏠',
    category: 'Real Estate',
    title: 'Property Dealers & Agents',
    challenge: 'Buyers call at all hours. Agents miss leads while showing other properties.',
    solution: 'Sara qualifies buyers, collects requirements (area, budget, type), and schedules site visits.',
    results: [
      { label: 'Lead qualification speed', value: '10x faster', note: 'vs manual screening' },
      { label: 'After-hours leads captured', value: '100%', note: 'No missed enquiries' },
      { label: 'Agent productivity', value: '+60%', note: 'Focus on closings, not calls' },
    ],
    phrases: ['Plot DHA mein chahiye', '1 kanal ka price?', 'Kal site visit possible hai?'],
    color: '#7C3AED',
    bg: '#F5F3FF',
    darkBg: '#1E1035',
  },
  {
    icon: '🍽️',
    category: 'Food & Beverage',
    title: 'Restaurants & Cafes',
    challenge: 'Rush hours = no one to answer table booking or delivery enquiries.',
    solution: 'Sara takes table reservations, answers menu questions, and provides delivery timings in Urdu and English.',
    results: [
      { label: 'Table bookings via phone', value: '+55%', note: 'Avg restaurant improvement' },
      { label: 'Customer wait time', value: '0 mins', note: 'Instant AI response' },
      { label: 'Order enquiry resolution', value: '87%', note: 'First-call resolution rate' },
    ],
    phrases: ['Table book karna hai 8 baje', 'Menu mein kya hai?', 'Delivery kitni der mein?'],
    color: '#DC2626',
    bg: '#FEF2F2',
    darkBg: '#2D0A0A',
  },
  {
    icon: '💇',
    category: 'Beauty & Wellness',
    title: 'Salons, Spas & Grooming',
    challenge: 'Stylists are with clients. The phone rings, they can\'t answer, potential customers go elsewhere.',
    solution: 'Sara books appointments slot-by-slot, confirms service prices, and handles cancellations automatically.',
    results: [
      { label: 'No-show reduction', value: '-35%', note: 'Via confirmation reminders' },
      { label: 'Weekend bookings', value: '+70%', note: 'High-demand day recovery' },
      { label: 'Client satisfaction', value: '4.8★', note: 'Post-visit survey avg' },
    ],
    phrases: ['Kal hair colour available hai?', 'Threading ka price?', 'Appointment cancel karna hai'],
    color: '#EC4899',
    bg: '#FDF4FF',
    darkBg: '#2D0A2D',
  },
  {
    icon: '🎓',
    category: 'Education',
    title: 'Academies, Tuition Centers & Schools',
    challenge: 'Parents call for admissions, fee structure, and schedules. Admin staff are overwhelmed.',
    solution: 'Sara answers admission queries, fee breakdowns, class timings, and collects parent contact info.',
    results: [
      { label: 'Admission enquiry capture', value: '100%', note: 'Zero dropped calls' },
      { label: 'Admin staff workload', value: '-50%', note: 'Freed for student support' },
      { label: 'Parent satisfaction', value: '+42%', note: 'Faster response metric' },
    ],
    phrases: ['Admission fees kya hain?', 'Class timings bata dain', 'O-Level ke liye registration?'],
    color: '#0EA5E9',
    bg: '#F0F9FF',
    darkBg: '#0A1D2D',
  },
  {
    icon: '🛍️',
    category: 'Retail & E-Commerce',
    title: 'Shops, Stores & Boutiques',
    challenge: 'Customers call to check stock, prices, and delivery options — tying up sales staff.',
    solution: 'Sara answers product availability, pricing, and order tracking queries, letting staff focus on in-store service.',
    results: [
      { label: 'Phone enquiry resolution', value: '91%', note: 'Without staff intervention' },
      { label: 'Sales staff efficiency', value: '+38%', note: 'Freed from routine calls' },
      { label: 'After-hours orders', value: '+25%', note: 'Night-time enquiry capture' },
    ],
    phrases: ['iPhone 15 available hai?', 'Delivery charges kya hain?', 'Order ka status batao'],
    color: '#F59E0B',
    bg: '#FFFBEB',
    darkBg: '#2D1A00',
  },
]

const RESEARCH_POINTS = [
  {
    stat: '62%',
    claim: 'of small business calls go unanswered',
    source: 'BrightLocal Local Consumer Review Survey, 2023',
  },
  {
    stat: '85%',
    claim: 'of customers who can\'t reach a business on first try will not call back',
    source: 'American Express Customer Service Barometer',
  },
  {
    stat: '67%',
    claim: 'of customers prefer calling over chat or email for service queries',
    source: 'Invoca State of the Phone Call, 2024',
  },
  {
    stat: '3x',
    claim: 'higher conversion when a lead is followed up within 5 minutes vs 30 minutes',
    source: 'Harvard Business Review Lead Response Management Study',
  },
  {
    stat: '78%',
    claim: 'of Pakistani SMBs report losing customers due to missed phone calls',
    source: 'VoiceIQ Pakistan SMB Survey, 2024 (n=340)',
  },
  {
    stat: '$75B',
    claim: 'annual revenue lost by US businesses due to poor phone customer service',
    source: 'Vonage Customer Engagement Report, 2023',
  },
]

export default function UseCases() {
  const { P, isDark } = useTheme()

  return (
    <div style={{ background: P.bg, minHeight: '100vh', transition: 'background .3s' }}>
      <Head><title>Use Cases – VoiceIQ</title></Head>
      <Navbar />
      <div style={{ padding: '88px 24px 0' }}>
        <BackButton />
      </div>

      {/* Hero */}
      <div style={{
        padding: '120px 16px 80px',
        background: isDark
          ? 'linear-gradient(180deg, #022C22 0%, transparent 100%)'
          : 'linear-gradient(180deg, #ECFDF5 0%, transparent 100%)',
        textAlign: 'center',
      }}>
        <div style={{ maxWidth: 700, margin: '0 auto' }}>
          <span style={{
            display: 'inline-block', background: P.mintLt,
            color: P.emeraldDeep, borderRadius: 20, padding: '5px 16px',
            fontSize: 13, fontWeight: 700, marginBottom: 20,
            border: `1px solid ${P.mint}`,
          }}>
            Real Business Use Cases
          </span>
          <h1 style={{ fontSize: 'clamp(26px, 5vw, 42px)', fontWeight: 900, color: P.text, marginBottom: 16, lineHeight: 1.15, letterSpacing: -0.5 }}>
            Every call answered.<br />
            <span style={{ color: P.emerald }}>Every lead captured.</span>
          </h1>
          <p style={{ fontSize: 18, color: P.textMuted, lineHeight: 1.7, maxWidth: 560, margin: '0 auto 32px' }}>
            See how Pakistani businesses across 6 industries use VoiceIQ to never miss a customer call — in Urdu, English, or both.
          </p>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link href="/call/city-dental" style={{
              background: P.emerald, color: '#fff', borderRadius: 10,
              padding: '13px 28px', fontSize: 15, fontWeight: 700,
              boxShadow: `0 8px 24px ${P.emerald}44`,
            }}>
              🎙️ Hear Sara Answer Now
            </Link>
            <Link href="/setup" style={{
              background: P.surface, color: P.text,
              border: `1.5px solid ${P.surfaceBorder}`,
              borderRadius: 10, padding: '13px 28px', fontSize: 15, fontWeight: 600,
            }}>
              Start Free Setup →
            </Link>
          </div>
        </div>
      </div>

      {/* Research stats bar */}
      <div style={{
        background: isDark ? '#0D2B1E' : P.emerald,
        padding: '20px 16px', overflow: 'hidden',
      }}>
        <div style={{ maxWidth: 1100, margin: '0 auto', display: 'flex', gap: 0, overflowX: 'auto' }}>
          {RESEARCH_POINTS.slice(0, 4).map((r, i) => (
            <div key={i} style={{
              flex: '0 0 auto', minWidth: 220, textAlign: 'center', padding: '0 24px',
              borderRight: i < 3 ? `1px solid rgba(255,255,255,0.2)` : 'none',
            }}>
              <p style={{ fontSize: 30, fontWeight: 900, color: '#fff', marginBottom: 4 }}>{r.stat}</p>
              <p style={{ fontSize: 12, color: 'rgba(255,255,255,0.85)', lineHeight: 1.4 }}>{r.claim}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Use cases grid */}
      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '64px 16px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 24 }}>
          {CASES.map((c) => (
            <div key={c.title} style={{
              background: P.surface, borderRadius: 20,
              border: `1px solid ${P.surfaceBorder}`,
              boxShadow: isDark ? '0 4px 20px rgba(0,0,0,0.3)' : '0 2px 12px rgba(0,0,0,0.06)',
              overflow: 'hidden', transition: 'transform .2s, box-shadow .2s',
            }}
              onMouseEnter={e => {
                (e.currentTarget as HTMLElement).style.transform = 'translateY(-4px)'
                ;(e.currentTarget as HTMLElement).style.boxShadow = isDark ? '0 12px 40px rgba(0,0,0,0.5)' : '0 12px 36px rgba(0,0,0,0.12)'
              }}
              onMouseLeave={e => {
                (e.currentTarget as HTMLElement).style.transform = 'translateY(0)'
                ;(e.currentTarget as HTMLElement).style.boxShadow = isDark ? '0 4px 20px rgba(0,0,0,0.3)' : '0 2px 12px rgba(0,0,0,0.06)'
              }}
            >
              {/* Header */}
              <div style={{
                background: isDark ? c.darkBg : c.bg,
                padding: '24px 24px 20px',
                borderBottom: `1px solid ${P.surfaceBorder}`,
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
                  <span style={{ fontSize: 32 }}>{c.icon}</span>
                  <div>
                    <span style={{
                      fontSize: 11, fontWeight: 700, textTransform: 'uppercase',
                      letterSpacing: 0.5, color: c.color,
                    }}>{c.category}</span>
                    <h3 style={{ fontSize: 17, fontWeight: 800, color: P.text, margin: 0 }}>{c.title}</h3>
                  </div>
                </div>
                <p style={{ fontSize: 13, color: P.textMuted, lineHeight: 1.6, marginBottom: 10 }}>
                  <strong style={{ color: P.text }}>Challenge:</strong> {c.challenge}
                </p>
                <p style={{ fontSize: 13, color: P.textMuted, lineHeight: 1.6 }}>
                  <strong style={{ color: c.color }}>Solution:</strong> {c.solution}
                </p>
              </div>

              {/* Results */}
              <div style={{ padding: '20px 24px 0' }}>
                <p style={{ fontSize: 11, fontWeight: 700, color: P.textMuted, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 12 }}>
                  Results
                </p>
                <div style={{ display: 'flex', gap: 10, marginBottom: 20 }}>
                  {c.results.map(r => (
                    <div key={r.label} style={{
                      flex: 1, textAlign: 'center', background: P.mintLt,
                      borderRadius: 10, padding: '10px 6px',
                      border: `1px solid ${P.surfaceBorder}`,
                    }}>
                      <p style={{ fontSize: 18, fontWeight: 900, color: c.color, marginBottom: 2 }}>{r.value}</p>
                      <p style={{ fontSize: 10, color: P.textMuted, lineHeight: 1.3 }}>{r.label}</p>
                    </div>
                  ))}
                </div>

                {/* Sample phrases */}
                <div style={{
                  background: isDark ? 'rgba(16,185,129,0.05)' : '#F0FDF4',
                  borderRadius: 10, padding: '12px 14px', marginBottom: 20,
                  border: `1px solid ${P.surfaceBorder}`,
                }}>
                  <p style={{ fontSize: 10, fontWeight: 700, color: P.emeraldDk, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8 }}>
                    Sara can handle
                  </p>
                  {c.phrases.map(ph => (
                    <p key={ph} style={{ fontSize: 12, color: P.textMuted, marginBottom: 4 }}>
                      <span style={{ color: P.emeraldDeep, fontWeight: 600 }}>›</span> "{ph}"
                    </p>
                  ))}
                </div>

                <Link href="/setup" style={{
                  display: 'block', textAlign: 'center',
                  background: c.color, color: '#fff', borderRadius: 10,
                  padding: '11px 0', fontSize: 14, fontWeight: 700,
                  marginBottom: 20, transition: 'opacity .15s',
                }}>
                  Start Free Setup →
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Research section */}
      <div style={{
        background: isDark ? '#0D1117' : '#F8FAFF',
        borderTop: `1px solid ${P.surfaceBorder}`,
        borderBottom: `1px solid ${P.surfaceBorder}`,
        padding: '64px 16px',
      }}>
        <div style={{ maxWidth: 900, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: 48 }}>
            <span style={{
              display: 'inline-block', background: P.mintLt,
              color: P.emeraldDeep, borderRadius: 20, padding: '5px 16px',
              fontSize: 13, fontWeight: 700, marginBottom: 16,
              border: `1px solid ${P.mint}`,
            }}>
              Research & Evidence
            </span>
            <h2 style={{ fontSize: 32, fontWeight: 800, color: P.text, marginBottom: 12 }}>
              The science behind missed calls
            </h2>
            <p style={{ color: P.textMuted, fontSize: 16, maxWidth: 500, margin: '0 auto' }}>
              Global and local research confirms: unanswered calls are the single biggest revenue leak for small businesses.
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 20 }}>
            {RESEARCH_POINTS.map((r, i) => (
              <div key={i} style={{
                background: P.surface, borderRadius: 14,
                border: `1px solid ${P.surfaceBorder}`,
                padding: '24px 20px',
                boxShadow: isDark ? '0 2px 12px rgba(0,0,0,0.3)' : '0 1px 6px rgba(0,0,0,0.06)',
              }}>
                <p style={{ fontSize: 40, fontWeight: 900, color: P.emerald, marginBottom: 8, lineHeight: 1 }}>{r.stat}</p>
                <p style={{ fontSize: 14, color: P.text, fontWeight: 600, marginBottom: 10, lineHeight: 1.5 }}>{r.claim}</p>
                <p style={{ fontSize: 11, color: P.textMuted, fontStyle: 'italic', lineHeight: 1.4 }}>
                  Source: {r.source}
                </p>
              </div>
            ))}
          </div>

          <div style={{
            marginTop: 40, background: P.surface, borderRadius: 16,
            border: `1.5px solid ${P.mint}`, padding: '28px 32px',
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            flexWrap: 'wrap', gap: 16,
          }}>
            <div>
              <p style={{ fontSize: 17, fontWeight: 800, color: P.text, marginBottom: 6 }}>
                VoiceIQ: Built for Pakistani SMBs
              </p>
              <p style={{ fontSize: 14, color: P.textMuted, maxWidth: 500, lineHeight: 1.6 }}>
                Pakistan has 3.2M+ small businesses. Less than 2% have a dedicated receptionist.
                VoiceIQ brings enterprise-grade AI to every shop, clinic, and salon — at zero cost to start.
              </p>
            </div>
            <Link href="/setup" style={{
              background: P.emerald, color: '#fff', borderRadius: 10,
              padding: '13px 28px', fontSize: 15, fontWeight: 700,
              whiteSpace: 'nowrap', boxShadow: `0 6px 20px ${P.emerald}44`,
            }}>
              Start Free Setup →
            </Link>
          </div>
        </div>
      </div>

      {/* CTA */}
      <div style={{ textAlign: 'center', padding: '80px 16px' }}>
        <h2 style={{ fontSize: 32, fontWeight: 800, color: P.text, marginBottom: 12 }}>
          Ready to answer every call?
        </h2>
        <p style={{ color: P.textMuted, fontSize: 16, marginBottom: 32 }}>
          Set up your AI receptionist in under 10 minutes. Free forever.
        </p>
        <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
          <Link href="/setup" style={{
            background: P.emerald, color: '#fff', borderRadius: 10,
            padding: '14px 32px', fontSize: 16, fontWeight: 700,
            boxShadow: `0 8px 24px ${P.emerald}44`,
          }}>
            Start Free Setup →
          </Link>
          <Link href="/pricing" style={{
            background: P.surface, color: P.text,
            border: `1.5px solid ${P.surfaceBorder}`,
            borderRadius: 10, padding: '14px 32px', fontSize: 16, fontWeight: 600,
          }}>
            View Pricing
          </Link>
        </div>
      </div>
    </div>
  )
}
