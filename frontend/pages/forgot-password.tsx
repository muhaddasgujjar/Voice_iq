import { useState, FormEvent } from 'react'
import Link from 'next/link'
import Head from 'next/head'
import Logo from '../components/Logo'
import { useTheme } from '../lib/theme'

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

export default function ForgotPassword() {
  const { P } = useTheme()
  const [email, setEmail]     = useState('')
  const [loading, setLoading] = useState(false)
  const [sent, setSent]       = useState(false)
  const [devLink, setDevLink] = useState<string | null>(null)
  const [message, setMessage] = useState('')
  const [error, setError]     = useState('')

  const inputSt: React.CSSProperties = {
    width: '100%', padding: '13px 16px',
    border: `1.5px solid ${P.surfaceBorder}`, borderRadius: 10,
    fontSize: 15, background: P.surface, color: P.text,
    fontFamily: 'inherit', outline: 'none', transition: 'border-color .2s',
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await fetch(`${API_URL}/api/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      })
      const data = await res.json()
      setMessage(data.message || '')
      setDevLink(data.dev_link || null)
      setSent(true)
    } catch {
      setError('Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center',
      justifyContent: 'center', padding: '24px',
      background: P.bg,
    }}>
      <Head><title>Forgot Password – VoiceIQ</title></Head>
      <div style={{ width: '100%', maxWidth: 440 }}>
        <div style={{ marginBottom: 32, textAlign: 'center' }}>
          <Logo size={32} />
        </div>

        {sent ? (
          <div style={{
            background: P.surface, border: `1px solid ${P.surfaceBorder}`,
            borderRadius: 16, padding: '36px 32px', textAlign: 'center',
          }}>
            <div style={{ fontSize: 48, marginBottom: 16 }}>{devLink ? '🔗' : '📬'}</div>
            <h1 style={{ fontSize: 22, fontWeight: 800, color: P.text, marginBottom: 12 }}>
              {devLink ? 'Use link below' : 'Check your email'}
            </h1>
            <p style={{ color: P.textMuted, fontSize: 14, lineHeight: 1.7, marginBottom: 20 }}>
              {message}
            </p>

            {devLink ? (
              <div style={{
                background: P.mintLt, border: `1px solid ${P.mint}`,
                borderRadius: 12, padding: '16px', marginBottom: 24, textAlign: 'left',
              }}>
                <p style={{ fontSize: 12, fontWeight: 700, color: P.emeraldDeep, marginBottom: 8 }}>
                  Reset link (expires in 1 hour):
                </p>
                <a
                  href={devLink}
                  style={{
                    fontSize: 13, color: P.emeraldDk, wordBreak: 'break-all',
                    fontWeight: 600, textDecoration: 'underline',
                  }}
                >
                  {devLink}
                </a>
                <p style={{ fontSize: 11, color: P.textMuted, marginTop: 10 }}>
                  Configure SMTP_EMAIL + SMTP_PASSWORD in .env to send this by email instead.
                </p>
              </div>
            ) : (
              <p style={{ fontSize: 13, color: P.textMuted, marginBottom: 24 }}>
                Check your inbox and spam folder. The link expires in 1 hour.
              </p>
            )}

            <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
              {devLink && (
                <a href={devLink} style={{
                  padding: '12px 24px', background: P.emerald, color: '#fff',
                  borderRadius: 10, fontWeight: 700, fontSize: 14, textDecoration: 'none',
                }}>
                  Reset Password →
                </a>
              )}
              <Link href="/login" style={{
                padding: '12px 24px',
                background: devLink ? P.surface : P.emerald,
                color: devLink ? P.textMuted : '#fff',
                border: devLink ? `1px solid ${P.surfaceBorder}` : 'none',
                borderRadius: 10, fontWeight: 700, fontSize: 14,
              }}>
                Back to Sign In
              </Link>
            </div>
          </div>
        ) : (
          <div style={{
            background: P.surface, border: `1px solid ${P.surfaceBorder}`,
            borderRadius: 16, padding: '36px 32px',
          }}>
            <h1 style={{ fontSize: 24, fontWeight: 800, color: P.text, marginBottom: 8 }}>
              Forgot password?
            </h1>
            <p style={{ color: P.textMuted, fontSize: 14, marginBottom: 28, lineHeight: 1.6 }}>
              Enter your email and we'll send you a reset link.
            </p>

            {error && (
              <div style={{
                background: '#FEF2F2', border: '1px solid #FECACA',
                borderRadius: 10, padding: '12px 16px', marginBottom: 20,
                color: '#DC2626', fontSize: 14,
              }}>
                {error}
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

              <button
                type="submit"
                disabled={loading || !email}
                style={{
                  padding: '14px',
                  background: loading || !email ? P.surfaceBorder : P.emerald,
                  color: loading || !email ? P.gray : '#fff',
                  border: 'none', borderRadius: 10,
                  fontSize: 15, fontWeight: 700,
                  cursor: loading ? 'not-allowed' : 'pointer',
                  transition: 'all .2s',
                }}
              >
                {loading ? 'Sending...' : 'Send Reset Link →'}
              </button>
            </form>

            <div style={{ textAlign: 'center', marginTop: 24 }}>
              <Link href="/login" style={{ fontSize: 14, color: P.emeraldDk, fontWeight: 600 }}>
                ← Back to Sign In
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
