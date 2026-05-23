import { createContext, useContext, useState, useEffect, ReactNode } from 'react'

export type Palette = {
  emerald: string; emeraldDk: string; emeraldDeep: string; emeraldLt: string
  mint: string; mintLt: string; cream: string; creamDk: string
  white: string; dark: string; mid: string; gray: string; grayLt: string
  bg: string; surface: string; surfaceBorder: string
  text: string; textMuted: string
}

export const LIGHT: Palette = {
  emerald:    '#10B981', emeraldDk: '#059669', emeraldDeep: '#065F46', emeraldLt: '#34D399',
  mint:       '#D1FAE5', mintLt:    '#ECFDF5', cream:       '#FFFBF0', creamDk:   '#FEF3C7',
  white:      '#FFFFFF', dark:      '#111827', mid:         '#374151', gray:      '#6B7280', grayLt: '#F9FAFB',
  bg:         '#FFFBF0', surface:   '#FFFFFF', surfaceBorder: '#D1FAE5',
  text:       '#111827', textMuted: '#6B7280',
}

export const DARK: Palette = {
  emerald:    '#10B981', emeraldDk: '#059669', emeraldDeep: '#34D399', emeraldLt: '#6EE7B7',
  mint:       '#064E3B', mintLt:    '#022C22', cream:       '#0D1117', creamDk:   '#161B22',
  white:      '#F0F6FC', dark:      '#F0F6FC', mid:         '#CDD9E5', gray:      '#8B949E', grayLt: '#1C2128',
  bg:         '#0D1117', surface:   '#161B22', surfaceBorder: '#30363D',
  text:       '#F0F6FC', textMuted: '#8B949E',
}

type ThemeCtx = { isDark: boolean; toggle: () => void; P: Palette }
const Ctx = createContext<ThemeCtx>({ isDark: false, toggle: () => {}, P: LIGHT })

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [isDark, setIsDark] = useState(false)
  useEffect(() => {
    if (localStorage.getItem('viq-dark') === 'true') setIsDark(true)
  }, [])
  const toggle = () => setIsDark(d => {
    localStorage.setItem('viq-dark', String(!d))
    return !d
  })
  return <Ctx.Provider value={{ isDark, toggle, P: isDark ? DARK : LIGHT }}>{children}</Ctx.Provider>
}

export const useTheme = () => useContext(Ctx)
