import { useEffect, useRef } from 'react'

interface Props {
  isDark: boolean
  fixed?: boolean
  style?: React.CSSProperties
}

// Voice-wave animation: flowing sine waves + rising particles — evokes audio/sound
export default function ElectricCanvas({ isDark, fixed = false, style }: Props) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let animId: number

    const waves = [
      { yFrac: 0.18, amp: 0.028, freq: 2.2, speed: 0.007, phase: 0.0, alpha: isDark ? 0.13 : 0.08 },
      { yFrac: 0.32, amp: 0.052, freq: 3.5, speed: 0.011, phase: 1.1, alpha: isDark ? 0.18 : 0.10 },
      { yFrac: 0.50, amp: 0.075, freq: 1.8, speed: 0.006, phase: 2.3, alpha: isDark ? 0.22 : 0.13 },
      { yFrac: 0.67, amp: 0.048, freq: 4.1, speed: 0.014, phase: 0.7, alpha: isDark ? 0.16 : 0.09 },
      { yFrac: 0.82, amp: 0.062, freq: 2.7, speed: 0.009, phase: 3.5, alpha: isDark ? 0.12 : 0.07 },
    ]

    const particles = Array.from({ length: 50 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: Math.random() * 2.2 + 0.6,
      vx: (Math.random() - 0.5) * 0.00022,
      vy: -(Math.random() * 0.00014 + 0.00007),
      alpha: Math.random() * 0.22 + 0.06,
    }))

    const resize = () => {
      canvas.width  = fixed ? window.innerWidth  : canvas.offsetWidth  || 800
      canvas.height = fixed ? window.innerHeight : canvas.offsetHeight || 600
    }

    const ro = new ResizeObserver(resize)
    ro.observe(canvas)
    resize()
    if (fixed) window.addEventListener('resize', resize)

    const baseColor  = isDark ? '16,185,129'  : '5,150,105'
    const glowColor  = isDark ? '52,211,153'  : '16,185,129'

    const draw = () => {
      const W = canvas.width
      const H = canvas.height
      ctx.clearRect(0, 0, W, H)

      // Sine waves
      waves.forEach(w => {
        w.phase += w.speed
        ctx.beginPath()
        ctx.moveTo(0, w.yFrac * H)
        for (let x = 0; x <= W; x += 3) {
          const y = w.yFrac * H + Math.sin(x / W * Math.PI * 2 * w.freq + w.phase) * w.amp * H
          ctx.lineTo(x, y)
        }
        ctx.strokeStyle = `rgba(${baseColor},${w.alpha})`
        ctx.lineWidth = 1.4
        ctx.stroke()
      })

      // Floating particles with radial glow
      particles.forEach(p => {
        p.x += p.vx
        p.y += p.vy
        if (p.y < -0.02) { p.y = 1.02; p.x = Math.random() }
        if (p.x < -0.01) p.x = 1.01
        if (p.x > 1.01)  p.x = -0.01

        const px = p.x * W
        const py = p.y * H
        const grd = ctx.createRadialGradient(px, py, 0, px, py, p.r * 5)
        grd.addColorStop(0, `rgba(${glowColor},${p.alpha * 0.9})`)
        grd.addColorStop(1, `rgba(${glowColor},0)`)
        ctx.fillStyle = grd
        ctx.beginPath()
        ctx.arc(px, py, p.r * 5, 0, Math.PI * 2)
        ctx.fill()

        ctx.fillStyle = `rgba(${glowColor},${p.alpha * 1.5})`
        ctx.beginPath()
        ctx.arc(px, py, p.r, 0, Math.PI * 2)
        ctx.fill()
      })

      // Vertical mic/bar equalizer columns at bottom — very subtle
      const cols = 24
      const colW = W / cols
      const now = Date.now() / 1000
      for (let i = 0; i < cols; i++) {
        const barH = (Math.sin(now * 2.1 + i * 0.55) * 0.5 + 0.5) * 0.06 * H
        const x = i * colW + colW * 0.2
        const alpha = isDark ? 0.07 : 0.04
        ctx.fillStyle = `rgba(${baseColor},${alpha})`
        ctx.fillRect(x, H - barH, colW * 0.6, barH)
      }

      animId = requestAnimationFrame(draw)
    }

    draw()

    return () => {
      cancelAnimationFrame(animId)
      ro.disconnect()
      if (fixed) window.removeEventListener('resize', resize)
    }
  }, [isDark, fixed])

  return (
    <canvas
      ref={ref}
      style={{
        position: fixed ? 'fixed' : 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        zIndex: fixed ? 0 : undefined,
        ...style,
      }}
    />
  )
}
