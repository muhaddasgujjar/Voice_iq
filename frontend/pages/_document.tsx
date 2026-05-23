import { Html, Head, Main, NextScript } from 'next/document'

export default function Document() {
  return (
    <Html lang="en">
      <Head>
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        <link rel="icon" href="/favicon.svg" sizes="any" />
        <meta name="theme-color" content="#10B981" />
        <meta name="description" content="VoiceIQ — Pakistan's AI voice receptionist. Answers calls in Urdu & English, books appointments, scores leads 24/7." />
      </Head>
      <body>
        <Main />
        <NextScript />
      </body>
    </Html>
  )
}
