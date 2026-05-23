import { useState, useEffect, FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/router'
import Head from 'next/head'
import Logo from '../components/Logo'
import { useTheme } from '../lib/theme'
import { useAuth } from '../lib/auth'

export default function Login() {
  const { P, isDark } = useTheme()
  const { login, user, loading: authLoading } = useAuth()
  const router = useRouter()
  const [email, setEmail]   = useState('')
  const [pass,  setPass]    = useState('')
  const [error, setError]   = useState('')
  const [loading, setLoading] = useState(false)
  const [showPass, setShowPass] = useState(false)

  const redirect = (router.query.next as string) || '/dashboard'

  // Already logged in → redirect
  useEffect(() => {
    if (!authLoading && user) router.replace(redirect)
  }, [user, authLoading])

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await login(email, pass)
      router.push(redirect)
    } catch (err: any) {
      setError(err.message || 'Login failed. Please try again.')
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

  return (
    <div style={{
      minHeight: '100vh', display: 'flex',
      background: isDark
        ? 'transparent'
        : 'transparent',
    }}>
      <Head><title>Log in – VoiceIQ</title></Head>
      {/* Left — branding panel */}
      <div style={{
        flex: '0 0 45%', display: 'flex', flexDirection: 'column',
        justifyContent: 'center', alignItems: 'center',
        background: isDark
          ? `linear-gradient(135deg, #022C22 0%, #065F46 100%)`
          : `linear-gradient(135deg, #065F46 0%, #10B981 100%)`,
        padding: '60px 48px',
        position: 'relative', overflow: 'hidden',
      }} className="auth-panel">
        {/* Decorative rings */}
        {[180, 320, 460].map(s => (
          <div key={s} style={{
            position: 'absolute', top: '50%', left: '50%',
            width: s, height: s, borderRadius: '50%',
            border: '1px solid rgba(255,255,255,0.1)',
            transform: 'translate(-50%, -50%)',
            pointerEvents: 'none',
          }} />
        ))}

        <div style={{ position: 'relative', textAlign: 'center', maxWidth: 340 }}>
          {/* Logo on dark bg */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, marginBottom: 32 }}>
            <svg width="40" height="40" viewBox="0 0 36 36" fill="none">
              <rect width="36" height="36" rx="9" fill="rgba(255,255,255,0.2)" />
              <rect x="7"  y="15" width="4" height="10" rx="2" fill="white" opacity="0.9" />
              <rect x="13" y="10" width="4" height="16" rx="2" fill="white" />
              <rect x="19" y="7"  width="4" height="22" rx="2" fill="white" />
              <rect x="25" y="12" width="4" height="13" rx="2" fill="white" opacity="0.9" />
            </svg>
            <span style={{ fontWeight: 800, fontSize: 28, color: '#fff', letterSpacing: -0.5 }}>VoiceIQ</span>
          </div>

          <h2 style={{ fontSize: 26, fontWeight: 800, color: '#fff', marginBottom: 16, lineHeight: 1.2 }}>
            Welcome back!
          </h2>
          <p style={{ color: 'rgba(255,255,255,0.8)', fontSize: 16, lineHeight: 1.7, marginBottom: 40 }}>
            Your AI receptionist is answering calls right now. Sign in to see your dashboard, leads, and analytics.
          </p>

          {/* Trust indicators */}
          {[
            '🔒 Your data is encrypted and private',
            '📊 Real-time call analytics',
            '🇵🇰 Built for Pakistan',
          ].map(t => (
            <div key={t} style={{
              display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12,
              textAlign: 'left',
            }}>
              <span style={{ fontSize: 14, color: 'rgba(255,255,255,0.85)' }}>{t}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Right — form */}
      <div style={{
        flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: '32px 24px',
      }}>
        <div style={{ width: '100%', maxWidth: 420 }}>
          {/* Mobile logo */}
          <div style={{ marginBottom: 32 }} className="mobile-logo">
            <Logo size={30} />
          </div>

          {/* Back button */}
          <button
            onClick={() => router.back()}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 6,
              background: 'none', border: `1px solid ${P.surfaceBorder}`,
              borderRadius: 8, padding: '6px 12px', cursor: 'pointer',
              color: P.textMuted, fontSize: 13, fontWeight: 600, marginBottom: 28,
              transition: 'all .2s',
            }}
            onMouseEnter={e => { e.currentTarget.style.background = P.mintLt; e.currentTarget.style.color = P.emeraldDeep }}
            onMouseLeave={e => { e.currentTarget.style.background = 'none'; e.currentTarget.style.color = P.textMuted }}
          >
            ← Back
          </button>

          <h1 style={{ fontSize: 28, fontWeight: 800, color: P.text, marginBottom: 6 }}>Sign In</h1>
          <p style={{ color: P.textMuted, fontSize: 15, marginBottom: 32 }}>
            Don't have an account?{' '}
            <Link href="/register" style={{ color: P.emeraldDk, fontWeight: 600 }}>Create one free →</Link>
          </p>

          {error && (
            <div style={{
              background: '#FEF2F2', border: '1px solid #FECACA',
              borderRadius: 10, padding: '12px 16px', marginBottom: 20,
              color: '#DC2626', fontSize: 14,
            }}>
              ⚠️ {error}
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: P.emeraldDeep, marginBottom: 7 }}>
                Email Address
              </label>
              <input
                type="email" required
                value={email} onChange={e => setEmail(e.target.value)}
                placeholder="you@example.com"
                style={inputSt}
                onFocus={e => (e.target.style.borderColor = P.emerald)}
                onBlur={e => (e.target.style.borderColor = P.surfaceBorder)}
              />
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 7 }}>
                <label style={{ fontSize: 13, fontWeight: 600, color: P.emeraldDeep }}>Password</label>
                <Link href="/forgot-password" style={{ fontSize: 13, color: P.emeraldDk, fontWeight: 500 }}>Forgot password?</Link>
              </div>
              <div style={{ position: 'relative' }}>
                <input
                  type={showPass ? 'text' : 'password'} required
                  value={pass} onChange={e => setPass(e.target.value)}
                  placeholder="••••••••"
                  style={{ ...inputSt, paddingRight: 48 }}
                  onFocus={e => (e.target.style.borderColor = P.emerald)}
                  onBlur={e => (e.target.style.borderColor = P.surfaceBorder)}
                />
                <button
                  type="button"
                  onClick={() => setShowPass(v => !v)}
                  style={{
                    position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)',
                    background: 'none', border: 'none', cursor: 'pointer',
                    fontSize: 16, color: P.textMuted,
                  }}
                >
                  {showPass ? '🙈' : '👁️'}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || !email || !pass}
              style={{
                padding: '14px', background: loading || !email || !pass ? P.surfaceBorder : P.emerald,
                color: loading || !email || !pass ? P.gray : '#fff',
                border: 'none', borderRadius: 10,
                fontSize: 15, fontWeight: 700, cursor: loading ? 'not-allowed' : 'pointer',
                transition: 'all .2s',
                boxShadow: !loading && email && pass ? `0 6px 18px ${P.emerald}44` : 'none',
              }}
            >
              {loading ? 'Signing in...' : 'Sign In →'}
            </button>
          </form>

          <div style={{ textAlign: 'center', marginTop: 32 }}>
            <p style={{ color: P.textMuted, fontSize: 13 }}>
              By continuing you agree to our{' '}
              <a href="#" style={{ color: P.emeraldDk }}>Terms of Service</a>
              {' '}and{' '}
              <a href="#" style={{ color: P.emeraldDk }}>Privacy Policy</a>
            </p>
          </div>

          {/* Demo access */}
          <div style={{
            marginTop: 24, background: P.mintLt, border: `1px solid ${P.mint}`,
            borderRadius: 12, padding: '14px 18px',
          }}>
            <p style={{ fontSize: 13, color: P.emeraldDeep, fontWeight: 600, marginBottom: 4 }}>
              🎙️ Try without signing in
            </p>
            <p style={{ fontSize: 13, color: P.textMuted, marginBottom: 10 }}>
              Explore VoiceIQ with our live demo — no account needed.
            </p>
            <a href="/call/city-dental" style={{
              display: 'inline-flex', alignItems: 'center', gap: 6,
              fontSize: 13, fontWeight: 700, color: P.emeraldDk,
            }}>
              Call City Dental Demo →
            </a>
          </div>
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
