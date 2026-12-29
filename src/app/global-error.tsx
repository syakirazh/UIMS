'use client'

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <html lang="en">
      <head>
        <title>Error · USAS Internship</title>
        <script src="/uims-theme-bootstrap.js" />
      </head>
      <body
        style={{
          margin: 0,
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 24,
          fontFamily: '"Manrope", ui-sans-serif, system-ui, sans-serif',
          background: '#f7f8fa',
          color: '#012951',
        }}
      >
        <main
          style={{
            width: '100%',
            maxWidth: 440,
            background: '#ffffff',
            border: '1px solid #e4e7ec',
            borderRadius: 20,
            padding: '36px 32px',
            textAlign: 'center',
          }}
        >
          <img
            src="/uims-brand-mark.svg"
            alt="UIMS logo"
            style={{ width: 52, height: 52, margin: '0 auto 16px', display: 'block' }}
          />
          <h1 style={{ fontSize: 22, fontWeight: 800, margin: '0 0 8px' }}>Unexpected error</h1>
          <p style={{ fontSize: 14, color: '#585f6b', lineHeight: 1.6, margin: '0 0 24px' }}>
            UIMS ran into a critical problem. Please try reloading the page.
          </p>
          <button
            type="button"
            onClick={reset}
            style={{
              border: 0,
              borderRadius: 10,
              padding: '10px 20px',
              background: '#012951',
              color: '#ffffff',
              fontSize: 14,
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Reload UIMS
          </button>
        </main>
      </body>
    </html>
  )
}
