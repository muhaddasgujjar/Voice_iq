import { useState, FormEvent, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/router'
import Head from 'next/head'
import Logo from '../components/Logo'
import { useTheme } from '../lib/theme'

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

export default function ResetPassword() {
  const { P } = useTheme()
  const router = useRouter()
  const [token, setToken] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const t = router.query.token as string | undefined
    if (t) setToken(t)
  }, [router.query.token])

  const mismatch = confirm.length > 0 && password !== confirm
  const weak = password.length > 0 && password.length < 6

  const inputSt: React.CSSProperties = {
    width: '100%', padding: '13px 16px',
    border: `1.5px solid ${P.surfaceBorder}`, borderRadius: 10,
    fontSize: 15, background: P.surface, color: P.text,
    fontFamily: 'inherit', outline: 'none', transition: 'border-color .2s',
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (password !== confirm) { setError('Passwords do not match'); return }
    if (password.length < 6) { setError('Password must be at least 6 characters'); return }
    setError('')
    setLoading(true)
    try {
      const res = await fetch(`${API_URL}/api/auth/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password }),
      })
      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.detail || 'Reset failed')
      }
      setDone(true)
    } catch (err: any) {
      setError(err.message || 'Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  if (!token) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: P.bg }}>
        <div style={{ textAlign: 'center', color: P.textMuted }}>
          <p style={{ marginBottom: 16 }}>Invalid reset link.</p>
          <Link href="/forgot-password" style={{ color: P.emeraldDk, fontWeight: 600 }}>Request a new one →</Link>
        </div>
      </div>
    )
  }

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center',
      justifyContent: 'center', padding: '24px', background: P.bg,
    }}>
      <Head><title>Reset Password – VoiceIQ</title></Head>
      <div style={{ width: '100%', maxWidth: 420 }}>
        <div style={{ marginBottom: 32, textAlign: 'center' }}>
          <Logo size={32} />
        </div>

        {done ? (
          <div style={{
            background: P.surface, border: `1px solid ${P.surfaceBorder}`,
            borderRadius: 16, padding: '36px 32px', textAlign: 'center',
          }}>
            <div style={{ fontSize: 48, marginBottom: 16 }}>✅</div>
            <h1 style={{ fontSize: 22, fontWeight: 800, color: P.text, marginBottom: 12 }}>Password updated!</h1>
            <p style={{ color: P.textMuted, fontSize: 14, lineHeight: 1.7, marginBottom: 28 }}>
              Your password has been changed. You can now sign in with your new password.
            </p>
            <Link href="/login" style={{
              display: 'inline-block', padding: '12px 28px',
              background: P.emerald, color: '#fff', borderRadius: 10,
              fontWeight: 700, fontSize: 14,
            }}>
              Sign In →
            </Link>
          </div>
        ) : (
          <div style={{
            background: P.surface, border: `1px solid ${P.surfaceBorder}`,
            borderRadius: 16, padding: '36px 32px',
          }}>
            <h1 style={{ fontSize: 24, fontWeight: 800, color: P.text, marginBottom: 8 }}>Set new password</h1>
            <p style={{ color: P.textMuted, fontSize: 14, marginBottom: 28 }}>
              Choose a strong password for your account.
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
                  New Password
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    type={showPass ? 'text' : 'password'} required minLength={6}
                    value={password} onChange={e => setPassword(e.target.value)}
                    placeholder="Min. 6 characters"
                    style={{ ...inputSt, paddingRight: 48, borderColor: weak ? '#F59E0B' : P.surfaceBorder }}
                    onFocus={e => (e.target.style.borderColor = P.emerald)}
                    onBlur={e => (e.target.style.borderColor = weak ? '#F59E0B' : P.surfaceBorder)}
                  />
                  <button type="button" onClick={() => setShowPass(v => !v)} style={{
                    position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)',
                    background: 'none', border: 'none', cursor: 'pointer', fontSize: 16, color: P.textMuted,
                  }}>
                    {showPass ? '🙈' : '👁️'}
                  </button>
                </div>
                {weak && <p style={{ fontSize: 12, color: '#F59E0B', marginTop: 5 }}>Too short — min. 6 characters</p>}
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: P.emeraldDeep, marginBottom: 7 }}>
                  Confirm Password
                </label>
                <input
                  type={showPass ? 'text' : 'password'} required
                  value={confirm} onChange={e => setConfirm(e.target.value)}
                  placeholder="Repeat password"
                  style={{ ...inputSt, borderColor: mismatch ? '#DC2626' : P.surfaceBorder }}
                  onFocus={e => (e.target.style.borderColor = mismatch ? '#DC2626' : P.emerald)}
                  onBlur={e => (e.target.style.borderColor = mismatch ? '#DC2626' : P.surfaceBorder)}
                />
                {mismatch && <p style={{ fontSize: 12, color: '#DC2626', marginTop: 5 }}>Passwords do not match</p>}
              </div>

              <button
                type="submit"
                disabled={loading || !password || !confirm || mismatch || weak}
                style={{
                  padding: '14px',
                  background: loading || !password || !confirm || mismatch || weak ? P.surfaceBorder : P.emerald,
                  color: loading || !password || !confirm || mismatch || weak ? P.gray : '#fff',
                  border: 'none', borderRadius: 10,
                  fontSize: 15, fontWeight: 700,
                  cursor: loading ? 'not-allowed' : 'pointer',
                  transition: 'all .2s',
                }}
              >
                {loading ? 'Updating...' : 'Update Password →'}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  )
}
