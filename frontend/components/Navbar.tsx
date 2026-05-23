import { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/router'
import Logo from './Logo'
import { useTheme } from '../lib/theme'
import { useAuth } from '../lib/auth'

const NAV_PUBLIC = [
  { label: 'Features',    href: '/#services'  },
  { label: 'Use Cases',   href: '/use-cases'  },
  { label: 'Pricing',     href: '/pricing'    },
  { label: 'How It Works',href: '/#about'     },
]

const NAV_AUTHED = [
  { label: 'Dashboard',    href: '/dashboard'    },
  { label: 'Appointments', href: '/appointments' },
  { label: 'Analytics',    href: '/analytics'    },
  { label: 'My Business',  href: '/business'     },
  { label: 'Billing',      href: '/billing'      },
]

function Avatar({ name, color }: { name: string; color: string }) {
  const initials = name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()
  return (
    <div style={{
      width: 34, height: 34, borderRadius: '50%',
      background: color, color: '#fff',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontWeight: 700, fontSize: 13, flexShrink: 0, cursor: 'pointer',
    }}>
      {initials}
    </div>
  )
}

export default function Navbar({ transparent = false }: { transparent?: boolean }) {
  const { isDark, toggle, P } = useTheme()
  const { user, logout, isAdmin } = useAuth()
  const router = useRouter()
  const [scrolled, setScrolled] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [userMenu, setUserMenu] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 48)
    window.addEventListener('scroll', fn)
    return () => window.removeEventListener('scroll', fn)
  }, [])

  useEffect(() => {
    const fn = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setUserMenu(false)
    }
    document.addEventListener('mousedown', fn)
    return () => document.removeEventListener('mousedown', fn)
  }, [])

  useEffect(() => setMobileOpen(false), [router.pathname])

  const navBg = transparent && !scrolled && !mobileOpen
    ? 'transparent'
    : isDark ? 'rgba(13,17,23,0.97)' : 'rgba(255,251,240,0.97)'

  const links = user ? NAV_AUTHED : NAV_PUBLIC

  return (
    <>
      <nav style={{
        position: 'fixed', top: 0, left: 0, right: 0, zIndex: 200,
        background: navBg,
        backdropFilter: (!transparent || scrolled) ? 'blur(14px)' : 'none',
        borderBottom: (!transparent || scrolled)
          ? `1px solid ${P.surfaceBorder}`
          : 'none',
        transition: 'all .3s',
        padding: '0 24px', height: 64,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        gap: 16,
      }}>
        {/* Logo */}
        <Logo size={30} />

        {/* Desktop links */}
        <div style={{ display: 'flex', gap: 4, alignItems: 'center', flex: 1, justifyContent: 'center' }} className="desk-nav">
          {links.map(l => {
            const active = router.pathname === l.href || router.asPath === l.href
            return (
              <Link key={l.href} href={l.href} style={{
                padding: '6px 14px', borderRadius: 8,
                fontSize: 14, fontWeight: 500,
                color: active ? P.emeraldDk : P.mid,
                background: active ? P.mintLt : 'transparent',
                transition: 'all .2s',
              }}
                onMouseEnter={e => { if (!active) { e.currentTarget.style.background = P.mintLt; e.currentTarget.style.color = P.emeraldDeep } }}
                onMouseLeave={e => { if (!active) { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = P.mid } }}
              >
                {l.label}
              </Link>
            )
          })}
        </div>

        {/* Right side */}
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexShrink: 0 }}>

          {/* Dark mode toggle */}
          <button
            onClick={toggle}
            title={isDark ? 'Light mode' : 'Dark mode'}
            style={{
              width: 36, height: 36, borderRadius: 8,
              background: isDark ? '#1C2128' : P.mintLt,
              border: `1px solid ${P.surfaceBorder}`,
              cursor: 'pointer', fontSize: 16,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              transition: 'all .2s', flexShrink: 0,
            }}
            onMouseEnter={e => (e.currentTarget.style.transform = 'scale(1.08)')}
            onMouseLeave={e => (e.currentTarget.style.transform = 'scale(1)')}
          >
            {isDark ? '☀️' : '🌙'}
          </button>

          {user ? (
            /* ── User menu ── */
            <div ref={menuRef} style={{ position: 'relative' }}>
              <button
                onClick={() => setUserMenu(v => !v)}
                style={{
                  display: 'flex', alignItems: 'center', gap: 8,
                  background: 'none', border: `1px solid ${P.surfaceBorder}`,
                  borderRadius: 10, padding: '4px 10px 4px 6px',
                  cursor: 'pointer', transition: 'background .2s',
                }}
                onMouseEnter={e => (e.currentTarget.style.background = P.mintLt)}
                onMouseLeave={e => (e.currentTarget.style.background = 'none')}
              >
                <Avatar name={user.name} color={P.emeraldDk} />
                <span style={{ fontSize: 13, fontWeight: 600, color: P.text, maxWidth: 100, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {user.name.split(' ')[0]}
                </span>
                <span style={{ fontSize: 10, color: P.textMuted }}>▾</span>
              </button>

              {userMenu && (
                <div style={{
                  position: 'absolute', top: '100%', right: 0, marginTop: 8,
                  background: P.surface, border: `1px solid ${P.surfaceBorder}`,
                  borderRadius: 12, padding: '8px',
                  boxShadow: isDark ? '0 12px 32px rgba(0,0,0,0.5)' : '0 8px 24px rgba(0,0,0,0.12)',
                  minWidth: 200, zIndex: 300,
                  animation: 'fadeInUp .15s ease',
                }}>
                  <div style={{ padding: '8px 12px 12px', borderBottom: `1px solid ${P.surfaceBorder}`, marginBottom: 8 }}>
                    <p style={{ fontWeight: 700, fontSize: 14, color: P.text }}>{user.name}</p>
                    <p style={{ fontSize: 12, color: P.textMuted }}>{user.email}</p>
                    <span style={{
                      display: 'inline-block', marginTop: 6,
                      background: P.mintLt, color: P.emeraldDeep,
                      borderRadius: 4, padding: '2px 8px', fontSize: 11, fontWeight: 700, textTransform: 'capitalize',
                    }}>
                      {user.plan} plan
                    </span>
                  </div>
                  {[
                    { label: '📊 Dashboard',       href: '/dashboard'       },
                    { label: '📅 Appointments',    href: '/appointments'    },
                    { label: '📈 Analytics',       href: '/analytics'       },
                    { label: '🏪 My Business',     href: '/business'        },
                    { label: '💳 Billing & Plans', href: '/billing'         },
                    { label: '🔑 Change Password', href: '/change-password' },
                    ...(isAdmin ? [{ label: '⚙️ Admin', href: '/admin' }] : []),
                  ].map(item => (
                    <Link key={item.href} href={item.href} style={{
                      display: 'block', padding: '9px 12px',
                      fontSize: 14, color: P.text,
                      borderRadius: 8, transition: 'background .15s',
                    }}
                      onMouseEnter={e => (e.currentTarget.style.background = P.mintLt)}
                      onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                    >
                      {item.label}
                    </Link>
                  ))}
                  <div style={{ borderTop: `1px solid ${P.surfaceBorder}`, marginTop: 8, paddingTop: 8 }}>
                    <button onClick={() => { logout(); router.push('/') }} style={{
                      width: '100%', padding: '9px 12px', textAlign: 'left',
                      fontSize: 14, color: '#DC2626',
                      background: 'none', border: 'none', cursor: 'pointer',
                      borderRadius: 8, transition: 'background .15s',
                    }}
                      onMouseEnter={e => (e.currentTarget.style.background = '#FEF2F2')}
                      onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                    >
                      🚪 Sign Out
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* ── Auth buttons ── */
            <>
              <Link href="/login" style={{
                padding: '8px 16px', fontSize: 14, fontWeight: 600,
                color: P.emeraldDeep, borderRadius: 8,
                border: `1px solid ${P.surfaceBorder}`,
                transition: 'all .2s',
              }}
                onMouseEnter={e => { e.currentTarget.style.background = P.mintLt }}
                onMouseLeave={e => { e.currentTarget.style.background = 'transparent' }}
              >
                Sign In
              </Link>
              <Link href="/register" style={{
                padding: '8px 18px', fontSize: 14, fontWeight: 700,
                background: P.emerald, color: '#fff',
                borderRadius: 8,
                boxShadow: `0 4px 12px ${P.emerald}44`,
              }}>
                Get Started →
              </Link>
            </>
          )}

          {/* Mobile hamburger */}
          <button
            onClick={() => setMobileOpen(v => !v)}
            style={{
              display: 'none', width: 36, height: 36, borderRadius: 8,
              background: P.mintLt, border: `1px solid ${P.surfaceBorder}`,
              cursor: 'pointer', fontSize: 18,
              alignItems: 'center', justifyContent: 'center',
            }}
            className="ham-btn"
          >
            {mobileOpen ? '✕' : '☰'}
          </button>
        </div>
      </nav>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div style={{
          position: 'fixed', top: 64, left: 0, right: 0, zIndex: 199,
          background: isDark ? 'rgba(13,17,23,0.99)' : 'rgba(255,251,240,0.99)',
          borderBottom: `1px solid ${P.surfaceBorder}`,
          padding: '16px 24px 24px',
          backdropFilter: 'blur(14px)',
          animation: 'fadeInUp .2s ease',
        }}>
          {links.map(l => (
            <Link key={l.href} href={l.href} style={{
              display: 'block', padding: '12px 0',
              fontSize: 16, fontWeight: 500, color: P.text,
              borderBottom: `1px solid ${P.surfaceBorder}`,
            }}>
              {l.label}
            </Link>
          ))}
          <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
            {user ? (
              <button onClick={() => { logout(); router.push('/') }} style={{
                flex: 1, padding: '12px', background: '#DC2626', color: '#fff',
                border: 'none', borderRadius: 10, fontWeight: 600, cursor: 'pointer', fontSize: 15,
              }}>Sign Out</button>
            ) : (
              <>
                <Link href="/login" style={{ flex: 1, padding: '12px', textAlign: 'center', border: `1px solid ${P.surfaceBorder}`, borderRadius: 10, fontWeight: 600, color: P.text, fontSize: 15 }}>Sign In</Link>
                <Link href="/register" style={{ flex: 1, padding: '12px', textAlign: 'center', background: P.emerald, color: '#fff', borderRadius: 10, fontWeight: 700, fontSize: 15 }}>Get Started</Link>
              </>
            )}
          </div>
        </div>
      )}

      {/* CSS for responsive nav */}
      <style>{`
        @media (max-width: 768px) {
          .desk-nav { display: none !important; }
          .ham-btn  { display: flex !important; }
        }
      `}</style>
    </>
  )
}
