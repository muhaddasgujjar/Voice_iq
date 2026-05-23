import type { AppProps } from 'next/app'
import '@livekit/components-styles'
import '../styles/globals.css'
import { ThemeProvider, useTheme } from '../lib/theme'
import { AuthProvider } from '../lib/auth'
import ElectricCanvas from '../components/ElectricCanvas'

function AppShell({ Component, pageProps }: AppProps) {
  const { isDark, P } = useTheme()
  return (
    <div style={{
      minHeight: '100vh',
      background: P.bg,
      color: P.text,
      transition: 'background .3s, color .3s',
      position: 'relative',
    }}>
      {/* Fixed electric canvas — always in the background */}
      <ElectricCanvas isDark={isDark} fixed />
      {/* Page content sits above canvas */}
      <div style={{ position: 'relative', zIndex: 1 }}>
        <Component {...pageProps} />
      </div>
    </div>
  )
}

export default function App(props: AppProps) {
  return (
    <ThemeProvider>
      <AuthProvider>
        <AppShell {...props} />
      </AuthProvider>
    </ThemeProvider>
  )
}
