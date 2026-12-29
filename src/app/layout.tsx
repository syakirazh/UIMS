import { Manrope } from 'next/font/google'
import './globals.css'
import Providers from './providers'
import JsonLd from '@/components/seo/JsonLd'

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://uims.usas.edu.my'

const manrope = Manrope({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-manrope',
  display: 'swap',
})

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'USAS Internship Portal (UIMS)',
    template: '%s | USAS Internship Portal',
  },
  description:
    'Official industrial training and internship placement portal for Universiti Sultan Azlan Shah (USAS). Browse approved host companies, apply online, and track supervision.',
  keywords: [
    'USAS',
    'Universiti Sultan Azlan Shah',
    'UIMS',
    'Latihan Industri',
    'Internship Portal Malaysia',
    'Industrial Training',
  ],
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    locale: 'en_MY',
    url: SITE_URL,
    siteName: 'USAS Internship Portal (UIMS)',
    title: 'USAS Internship Portal (UIMS)',
    description:
      'Discover approved Malaysian host companies, submit applications, and stay aligned with your academic supervisor at USAS.',
    images: [{ url: '/uims-home-icon.png', width: 512, height: 512, alt: 'USAS Internship Portal' }],
  },
  twitter: {
    card: 'summary',
    title: 'USAS Internship Portal (UIMS)',
    description:
      'Official industrial training and internship placement portal for Universiti Sultan Azlan Shah.',
    images: ['/uims-home-icon.png'],
  },
  robots: {
    index: true,
    follow: true,
  },
  icons: {
    icon: [
      { url: '/uims-brand-mark.svg', type: 'image/svg+xml' },
      { url: '/favicon.ico', sizes: '32x32' },
    ],
    apple: '/uims-home-icon.png',
  },
}

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={manrope.variable} suppressHydrationWarning>
      <head>
        {/* eslint-disable-next-line @next/next/no-sync-scripts */}
        <script src="/uims-theme-bootstrap.js" />
        <JsonLd />
      </head>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
