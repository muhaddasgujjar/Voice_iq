import { useState, useEffect, FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/router'
import Head from 'next/head'
import Logo from '../components/Logo'
import { useTheme } from '../lib/theme'
import { useAuth } from '../lib/auth'

const BUSINESS_TYPES = ['Clinic / Hospital', 'Real Estate', 'Restaurant', 'Salon / Spa', 'Retail / Shop', 'Education', 'Other']

export default function Register() {
  const { P, isDark } = useTheme()
  const { register, user, loading: authLoading } = useAuth()
  const router = useRouter()

  const [step, setStep] = useState<1 | 2>(1)

  // Already logged in → redirect to setup or dashboard
  useEffect(() => {
    if (!authLoading && user) router.replace('/setup')
  }, [user, authLoading])
  const [name,     setName]     = useState('')
  const [email,    setEmail]    = useState('')
  const [pass,     setPass]     = useState('')
  const [bizType,  setBizType]  = useState('')
  const [error,    setError]    = useState('')
  const [loading,  setLoading]  = useState(false)
  const [showPass, setShowPass] = useState(false)

  const strong = pass.length >= 8 && /[A-Z]/.test(pass) && /[0-9]/.test(pass)
  const passStrength = pass.length === 0 ? 0 : pass.length < 6 ? 1 : strong ? 3 : 2
  const strengthColor = ['transparent', '#DC2626', '#F59E0B', '#10B981'][passStrength]
  const strengthLabel = ['', 'Weak', 'Good', 'Strong'][passStrength]

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (step === 1) { setStep(2); return }
    setError('')
    setLoading(true)
    try {
      await register(name, email, pass)
      router.push('/setup')
    } catch (err: any) {
      setError(err.message || 'Registration failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const inputSt: React.CSSProperties = {
    width: '100%', padding: '13px 16px',
    border: `1.5px solid ${P.surfaceBorder}`, borderRadius: 10,
    fontSize: 15, background: P.surface, color: P.text,
    fontFamily: 'inherit', outline: 'none', transition: 'border-color .2s',
  }

  const focusIn  = (e: React.FocusEvent<HTMLInputElement>) => (e.target.style.borderColor = P.emerald)
  const focusOut = (e: React.FocusEvent<HTMLInputElement>) => (e.target.style.borderColor = P.surfaceBorder)

  return (
    <div style={{ minHeight: '100vh', display: 'flex' }}>
      <Head><title>Create Account – VoiceIQ</title></Head>
      {/* Left panel */}
      <div style={{
        flex: '0 0 45%', display: 'flex', flexDirection: 'column',
        justifyContent: 'center', alignItems: 'center',
        background: isDark
          ? `linear-gradient(135deg, #022C22 0%, #065F46 100%)`
          : `linear-gradient(135deg, #065F46 0%, #10B981 100%)`,
        padding: '60px 48px', position: 'relative', overflow: 'hidden',
      }} className="auth-panel">
        {[180, 320, 460].map(s => (
          <div key={s} style={{
            position: 'absolute', top: '50%', left: '50%',
            width: s, height: s, borderRadius: '50%',
            border: '1px solid rgba(255,255,255,0.1)',
            transform: 'translate(-50%, -50%)', pointerEvents: 'none',
          }} />
        ))}

        <div style={{ position: 'relative', textAlign: 'center', maxWidth: 340 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, marginBottom: 32 }}>
            <svg width="40" height="40" viewBox="0 0 36 36" fill="none">
              <rect width="36" height="36" rx="9" fill="rgba(255,255,255,0.2)" />
              <rect x="7" y="15" width="4" height="10" rx="2" fill="white" opacity="0.9" />
              <rect x="13" y="10" width="4" height="16" rx="2" fill="white" />
              <rect x="19" y="7" width="4" height="22" rx="2" fill="white" />
              <rect x="25" y="12" width="4" height="13" rx="2" fill="white" opacity="0.9" />
            </svg>
            <span style={{ fontWeight: 800, fontSize: 28, color: '#fff', letterSpacing: -0.5 }}>VoiceIQ</span>
          </div>

          <h2 style={{ fontSize: 26, fontWeight: 800, color: '#fff', marginBottom: 16, lineHeight: 1.2 }}>
            Start answering every call — free.
          </h2>
          <p style={{ color: 'rgba(255,255,255,0.8)', fontSize: 15, lineHeight: 1.7, marginBottom: 36 }}>
            Set up your AI receptionist in under 10 minutes. No credit card. No tech knowledge needed.
          </p>

          {[
            { icon: '✅', text: 'Free tier: 20 calls/month' },
            { icon: '🗣️', text: 'Urdu + English support' },
            { icon: '📅', text: 'Auto appointment booking' },
            { icon: '🔥', text: 'Smart lead scoring' },
            { icon: '📊', text: 'Full call analytics' },
          ].map(item => (
            <div key={item.text} style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10, textAlign: 'left' }}>
              <span style={{ fontSize: 16 }}>{item.icon}</span>
              <span style={{ fontSize: 14, color: 'rgba(255,255,255,0.9)' }}>{item.text}</span>
            </div>
          ))}

          {/* Social proof */}
          <div style={{
            marginTop: 32, background: 'rgba(255,255,255,0.12)', borderRadius: 12,
            padding: '16px 20px', textAlign: 'left',
          }}>
            <p style={{ fontSize: 14, color: 'rgba(255,255,255,0.9)', lineHeight: 1.6, fontStyle: 'italic' }}>
              "VoiceIQ ne hamare appointment bookings 40% barha diye pehle hi mahine mein."
            </p>
            <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.65)', marginTop: 8 }}>
              — Dr. Ahmed Khan, City Dental Lahore
            </p>
          </div>
        </div>
      </div>

      {/* Right — form */}
      <div style={{
        flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: '32px 24px',
      }}>
        <div style={{ width: '100%', maxWidth: 440 }}>
          <div style={{ marginBottom: 32 }} className="mobile-logo"><Logo size={30} /></div>

          {/* Back button */}
          <button
            onClick={() => router.back()}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 6,
              background: 'none', border: `1px solid ${P.surfaceBorder}`,
              borderRadius: 8, padding: '6px 12px', cursor: 'pointer',
              color: P.textMuted, fontSize: 13, fontWeight: 600, marginBottom: 20,
              transition: 'all .2s',
            }}
            onMouseEnter={e => { e.currentTarget.style.background = P.mintLt; e.currentTarget.style.color = P.emeraldDeep }}
            onMouseLeave={e => { e.currentTarget.style.background = 'none'; e.currentTarget.style.color = P.textMuted }}
          >
            ← Back
          </button>

          {/* Step indicator */}
          <div style={{ display: 'flex', gap: 8, marginBottom: 28 }}>
            {[1, 2].map(n => (
              <div key={n} style={{
                flex: 1, height: 4, borderRadius: 2,
                background: step >= n ? P.emerald : P.surfaceBorder,
                transition: 'background .3s',
              }} />
            ))}
          </div>

          <h1 style={{ fontSize: 28, fontWeight: 800, color: P.text, marginBottom: 6 }}>
            {step === 1 ? 'Create Account' : 'Almost Done!'}
          </h1>
          <p style={{ color: P.textMuted, fontSize: 15, marginBottom: 28 }}>
            {step === 1
              ? <>Already have an account? <Link href="/login" style={{ color: P.emeraldDk, fontWeight: 600 }}>Sign in →</Link></>
              : 'Tell us a bit about your business (optional).'
            }
          </p>

          {error && (
            <div style={{ background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: 10, padding: '12px 16px', marginBottom: 20, color: '#DC2626', fontSize: 14 }}>
              ⚠️ {error}
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            {step === 1 && (
              <>
                <div>
                  <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: P.emeraldDeep, marginBottom: 7 }}>Full Name</label>
                  <input required value={name} onChange={e => setName(e.target.value)}
                    placeholder="Muhammad Ali" style={inputSt} onFocus={focusIn} onBlur={focusOut} />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: P.emeraldDeep, marginBottom: 7 }}>Email Address</label>
                  <input type="email" required value={email} onChange={e => setEmail(e.target.value)}
                    placeholder="you@example.com" style={inputSt} onFocus={focusIn} onBlur={focusOut} />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: P.emeraldDeep, marginBottom: 7 }}>Password</label>
                  <div style={{ position: 'relative' }}>
                    <input
                      type={showPass ? 'text' : 'password'} required minLength={6}
                      value={pass} onChange={e => setPass(e.target.value)}
                      placeholder="Min. 6 characters" style={{ ...inputSt, paddingRight: 48 }}
                      onFocus={focusIn} onBlur={focusOut}
                    />
                    <button type="button" onClick={() => setShowPass(v => !v)} style={{
                      position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)',
                      background: 'none', border: 'none', cursor: 'pointer', fontSize: 16, color: P.textMuted,
                    }}>{showPass ? '🙈' : '👁️'}</button>
                  </div>
                  {pass.length > 0 && (
                    <div style={{ marginTop: 8, display: 'flex', gap: 6, alignItems: 'center' }}>
                      {[1, 2, 3].map(n => (
                        <div key={n} style={{ flex: 1, height: 3, borderRadius: 2, background: passStrength >= n ? strengthColor : P.surfaceBorder, transition: 'background .3s' }} />
                      ))}
                      <span style={{ fontSize: 12, color: strengthColor, fontWeight: 600, minWidth: 40 }}>{strengthLabel}</span>
                    </div>
                  )}
                </div>
              </>
            )}

            {step === 2 && (
              <>
                <div>
                  <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: P.emeraldDeep, marginBottom: 7 }}>Business Type (optional)</label>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                    {BUSINESS_TYPES.map(t => (
                      <button key={t} type="button" onClick={() => setBizType(t)} style={{
                        padding: '10px 12px', borderRadius: 8, fontSize: 13, fontWeight: 500,
                        cursor: 'pointer', textAlign: 'left', transition: 'all .15s',
                        background: bizType === t ? P.emerald : P.surface,
                        color: bizType === t ? '#fff' : P.text,
                        border: `1.5px solid ${bizType === t ? P.emerald : P.surfaceBorder}`,
                      }}>
                        {t}
                      </button>
                    ))}
                  </div>
                </div>

                <div style={{ background: P.mintLt, border: `1px solid ${P.mint}`, borderRadius: 12, padding: '14px 16px' }}>
                  <p style={{ fontSize: 13, color: P.emeraldDeep, fontWeight: 600, marginBottom: 4 }}>🎉 You're almost set!</p>
                  <p style={{ fontSize: 13, color: P.textMuted }}>
                    Your account is ready. Next, you'll set up your AI receptionist — takes about 3 minutes.
                  </p>
                </div>
              </>
            )}

            <div style={{ display: 'flex', gap: 10 }}>
              {step === 2 && (
                <button type="button" onClick={() => setStep(1)} style={{
                  padding: '14px 20px', background: P.surface, color: P.text,
                  border: `1.5px solid ${P.surfaceBorder}`, borderRadius: 10,
                  fontSize: 15, fontWeight: 600, cursor: 'pointer',
                }}>← Back</button>
              )}
              <button type="submit" disabled={loading || !name || !email || pass.length < 6} style={{
                flex: 1, padding: '14px',
                background: loading || !name || !email || pass.length < 6 ? P.surfaceBorder : P.emerald,
                color: loading || !name || !email || pass.length < 6 ? P.gray : '#fff',
                border: 'none', borderRadius: 10,
                fontSize: 15, fontWeight: 700, cursor: loading ? 'not-allowed' : 'pointer',
                transition: 'all .2s',
                boxShadow: !loading && name && email && pass.length >= 6 ? `0 6px 18px ${P.emerald}44` : 'none',
              }}>
                {loading ? 'Creating account...' : step === 1 ? 'Continue →' : '🚀 Create Account & Set Up'}
              </button>
            </div>
          </form>

          <p style={{ textAlign: 'center', color: P.textMuted, fontSize: 13, marginTop: 20 }}>
            No credit card required · Free to start
          </p>
        </div>
      </div>

      <style>{`
        @media (max-width: 768px) {
          .auth-panel { display: none !important; }
          .mobile-logo { display: block !important; }
        }
        .mobile-logo { display: none; }
      `}</style>
    </div>
  )
}
