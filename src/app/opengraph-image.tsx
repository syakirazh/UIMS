import { ImageResponse } from 'next/og'

export const alt = 'USAS Internship Portal'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '64px 72px',
          background: 'linear-gradient(135deg, #011326 0%, #012951 65%, #0a3c70 100%)',
          color: '#ffffff',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '18px' }}>
          <div
            style={{
              width: '56px',
              height: '56px',
              borderRadius: '14px',
              background: '#dd9933',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#012142',
              fontWeight: 800,
              fontSize: '26px',
            }}
          >
            U
          </div>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontSize: '28px', fontWeight: 800, letterSpacing: '0.04em' }}>UIMS</span>
            <span style={{ fontSize: '14px', color: '#f3d591', textTransform: 'uppercase', letterSpacing: '0.12em' }}>
              Universiti Sultan Azlan Shah
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', maxWidth: '900px' }}>
          <span
            style={{
              fontSize: '60px',
              fontWeight: 800,
              lineHeight: 1.08,
              letterSpacing: '-0.02em',
            }}
          >
            Find the internship that{' '}
            <span style={{ color: '#dd9933' }}>launches your career</span>.
          </span>
          <span style={{ marginTop: '22px', fontSize: '24px', color: 'rgba(255,255,255,0.78)', lineHeight: 1.4 }}>
            Official industrial training portal for students, academic supervisors, and administrators.
          </span>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderTop: '1px solid rgba(255,255,255,0.16)',
            paddingTop: '24px',
            fontSize: '18px',
            color: 'rgba(255,255,255,0.7)',
          }}
        >
          <span>uims.usas.edu.my</span>
          <span style={{ color: '#ecc31f', fontWeight: 700 }}>Vetted Companies · Real-Time Tracking</span>
        </div>
      </div>
    ),
    { ...size },
  )
}
