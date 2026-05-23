import Link from 'next/link'
import { useTheme } from '../lib/theme'

export default function Logo({ size = 32 }: { size?: number }) {
  const { P } = useTheme()
  return (
    <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: 9, textDecoration: 'none' }}>
      {/* Equalizer / sound-wave mark */}
      <svg width={size} height={size} viewBox="0 0 36 36" fill="none" aria-hidden>
        <rect width="36" height="36" rx="9" fill={P.emerald} />
        {/* Animated equalizer bars */}
        <rect x="7"  y="15" width="4" height="10" rx="2" fill="white" opacity="0.9" />
        <rect x="13" y="10" width="4" height="16" rx="2" fill="white" />
        <rect x="19" y="7"  width="4" height="22" rx="2" fill="white" />
        <rect x="25" y="12" width="4" height="13" rx="2" fill="white" opacity="0.9" />
      </svg>
      <span style={{
        fontWeight: 800, fontSize: size * 0.625,
        color: P.emeraldDeep, letterSpacing: -0.5,
        lineHeight: 1,
      }}>
        VoiceIQ
      </span>
    </Link>
  )
}
