import { useState, FormEvent, useEffect } from 'react'
import Link from 'next/link'
import Head from 'next/head'
import { useRouter } from 'next/router'
import Logo from '../components/Logo'
import { useTheme } from '../lib/theme'
import { useAuth } from '../lib/auth'

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

export default function ChangePassword() {
  const { P } = useTheme()
  const { user, token, loading: authLoading } = useAuth()
  const router = useRouter()

  const [current,  setCurrent]  = useState('')
  const [next,     setNext]     = useState('')
  const [confirm,  setConfirm]  = useState('')
  const [showPass, setShowPass] = useState(false)
  const [loading,  setLoading]  = useState(false)
  const [done,     setDone]     = useState(false)
  const [error,    setError]    = useState('')

  useEffect(() => {
    if (!authLoading && !user) router.replace('/login?next=/change-password')
  }, [user, authLoading])

  const mismatch = confirm.length > 0 && next !== confirm
  const weak     = next.length > 0 && next.length < 6
  const canSubmit = current && next && confirm && !mismatch && !weak && !loading

  const inputSt: React.CSSProperties = {
    width: '100%', padding: '13px 16px',
    border: `1.5px solid ${P.surfaceBorder}`, borderRadius: 10,
    fontSize: 15, background: P.surface, color: P.text,
    fontFamily: 'inherit', outline: 'none', transition: 'border-color .2s',
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (next !== confirm) { setError('New passwords do not match'); return }
    if (next.length < 6)  { setError('New password must be at least 6 characters'); return }
    setError('')
    setLoading(true)
    try {
      const res = await fetch(`${API_URL}/api/auth/change-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ current_password: current, new_password: next }),
      })
      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.detail || 'Failed to change password')
      }
      setDone(true)
    } catch (err: any) {
      setError(err.message || 'Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  if (authLoading || !user) return null

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center',
      justifyContent: 'center', padding: '24px', background: P.bg,
    }}>
      <Head><title>Change Password – VoiceIQ</title></Head>
      <div style={{ width: '100%', maxWidth: 420 }}>
        <div style={{ marginBottom: 32, textAlign: 'center' }}>
          <Logo size={32} />
        </div>

        {done ? (
          <div style={{
            background: P.surface, border: `1px solid ${P.surfaceBorder}`,
            borderRadius: 16, padding: '40px 32px', textAlign: 'center',
          }}>
            <div style={{ fontSize: 52, marginBottom: 16 }}>✅</div>
            <h1 style={{ fontSize: 22, fontWeight: 800, color: P.text, marginBottom: 12 }}>
              Password changed!
            </h1>
            <p style={{ color: P.textMuted, fontSize: 14, lineHeight: 1.7, marginBottom: 28 }}>
              Your password has been updated successfully.
            </p>
            <Link href="/dashboard" style={{
              display: 'inline-block', padding: '12px 28px',
              background: P.emerald, color: '#fff', borderRadius: 10,
              fontWeight: 700, fontSize: 14,
            }}>
              Back to Dashboard
            </Link>
          </div>
        ) : (
          <div style={{
            background: P.surface, border: `1px solid ${P.surfaceBorder}`,
            borderRadius: 16, padding: '36px 32px',
          }}>
            <button
              onClick={() => router.back()}
              style={{
                display: 'inline-flex', alignItems: 'center', gap: 6,
                background: 'none', border: `1px solid ${P.surfaceBorder}`,
                borderRadius: 8, padding: '6px 12px', cursor: 'pointer',
                color: P.textMuted, fontSize: 13, fontWeight: 600, marginBottom: 24,
                transition: 'all .2s',
              }}
              onMouseEnter={e => { e.currentTarget.style.background = P.mintLt; e.currentTarget.style.color = P.emeraldDeep }}
              onMouseLeave={e => { e.currentTarget.style.background = 'none'; e.currentTarget.style.color = P.textMuted }}
            >
              ← Back
            </button>

            <h1 style={{ fontSize: 24, fontWeight: 800, color: P.text, marginBottom: 6 }}>
              Change Password
            </h1>
            <p style={{ color: P.textMuted, fontSize: 14, marginBottom: 28 }}>
              Signed in as <strong style={{ color: P.text }}>{user.email}</strong>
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
              {/* Current password */}
              <div>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: P.emeraldDeep, marginBottom: 7 }}>
                  Current Password
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    type={showPass ? 'text' : 'password'} required
                    value={current} onChange={e => setCurrent(e.target.value)}
                    placeholder="Your current password"
                    style={{ ...inputSt, paddingRight: 48 }}
                    onFocus={e => (e.target.style.borderColor = P.emerald)}
                    onBlur={e => (e.target.style.borderColor = P.surfaceBorder)}
                  />
                  <button type="button" onClick={() => setShowPass(v => !v)} style={{
                    position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)',
                    background: 'none', border: 'none', cursor: 'pointer', fontSize: 16, color: P.textMuted,
                  }}>
                    {showPass ? '🙈' : '👁️'}
                  </button>
                </div>
              </div>

              {/* New password */}
              <div>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: P.emeraldDeep, marginBottom: 7 }}>
                  New Password
                </label>
                <input
                  type={showPass ? 'text' : 'password'} required minLength={6}
                  value={next} onChange={e => setNext(e.target.value)}
                  placeholder="Min. 6 characters"
                  style={{ ...inputSt, borderColor: weak ? '#F59E0B' : P.surfaceBorder }}
                  onFocus={e => (e.target.style.borderColor = P.emerald)}
                  onBlur={e => (e.target.style.borderColor = weak ? '#F59E0B' : P.surfaceBorder)}
                />
                {weak && <p style={{ fontSize: 12, color: '#F59E0B', marginTop: 5 }}>Too short — min. 6 characters</p>}
              </div>

              {/* Confirm */}
              <div>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: P.emeraldDeep, marginBottom: 7 }}>
                  Confirm New Password
                </label>
                <input
                  type={showPass ? 'text' : 'password'} required
                  value={confirm} onChange={e => setConfirm(e.target.value)}
                  placeholder="Repeat new password"
                  style={{ ...inputSt, borderColor: mismatch ? '#DC2626' : P.surfaceBorder }}
                  onFocus={e => (e.target.style.borderColor = mismatch ? '#DC2626' : P.emerald)}
                  onBlur={e => (e.target.style.borderColor = mismatch ? '#DC2626' : P.surfaceBorder)}
                />
                {mismatch && <p style={{ fontSize: 12, color: '#DC2626', marginTop: 5 }}>Passwords do not match</p>}
              </div>

              <button
                type="submit"
                disabled={!canSubmit}
                style={{
                  padding: '14px',
                  background: canSubmit ? P.emerald : P.surfaceBorder,
                  color: canSubmit ? '#fff' : P.gray,
                  border: 'none', borderRadius: 10,
                  fontSize: 15, fontWeight: 700,
                  cursor: canSubmit ? 'pointer' : 'not-allowed',
                  transition: 'all .2s',
                  boxShadow: canSubmit ? `0 6px 18px ${P.emerald}44` : 'none',
                }}
              >
                {loading ? 'Updating...' : 'Update Password →'}
              </button>
            </form>

            <div style={{ textAlign: 'center', marginTop: 20 }}>
              <Link href="/forgot-password" style={{ fontSize: 13, color: P.emeraldDk, fontWeight: 500 }}>
                Forgot current password? Reset via email →
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
