import { useRouter } from 'next/router'
import { useTheme } from '../lib/theme'

export default function BackButton({ style }: { style?: React.CSSProperties }) {
  const router = useRouter()
  const { P } = useTheme()

  return (
    <button
      onClick={() => router.back()}
      style={{
        display: 'inline-flex', alignItems: 'center', gap: 6,
        background: 'none', border: `1px solid ${P.surfaceBorder}`,
        borderRadius: 8, padding: '7px 14px',
        cursor: 'pointer', color: P.textMuted, fontSize: 13, fontWeight: 600,
        transition: 'all .2s', marginBottom: 24,
        ...style,
      }}
      onMouseEnter={e => { e.currentTarget.style.background = P.mintLt; e.currentTarget.style.color = P.emeraldDeep; e.currentTarget.style.borderColor = P.mint }}
      onMouseLeave={e => { e.currentTarget.style.background = 'none'; e.currentTarget.style.color = P.textMuted; e.currentTarget.style.borderColor = P.surfaceBorder }}
    >
      ← Back
    </button>
  )
}
