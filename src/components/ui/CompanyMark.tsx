import type { CSSProperties } from 'react'
import { cn, initials, avatarColor } from '@/lib/helpers'

function companyBrandSvg(lowerName: string) {
  if (lowerName.includes('maybank')) {
    return {
      bg: '#f4c430',
      svg: (
        <path
          d="M7 24V8h4.2l4.8 7.5L20.8 8H25v16h-3.8V13.6L16 21.4l-5.2-7.8V24H7z"
          fill="#012142"
        />
      ),
    }
  }
  if (lowerName.includes('grab')) {
    return {
      bg: '#00b14f',
      svg: <path d="M22 10.5A8 8 0 1 0 24 16h-7" stroke="#ffffff" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />,
    }
  }
  if (lowerName.includes('airasia')) {
    return {
      bg: '#dc2626',
      svg: <path d="M8 23l8-15 8 15M11.5 17h9" stroke="#ffffff" strokeWidth="3.1" strokeLinecap="round" strokeLinejoin="round" />,
    }
  }
  if (lowerName.includes('technova')) {
    return {
      bg: '#1565c0',
      svg: (
        <>
          <path d="M16 6l9 5.2v9.6L16 26l-9-5.2v-9.6L16 6z" stroke="#ffffff" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M16 6v20M7 11.2l9 5.3 9-5.3" stroke="#ecc31f" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
        </>
      ),
    }
  }
  if (lowerName.includes('petronas')) {
    return {
      bg: '#00a19c',
      svg: <path d="M16 5c4.5 5 8 8.5 8 13a8 8 0 1 1-16 0c0-4.5 3.5-8 8-13z" stroke="#ffffff" strokeWidth="2.8" strokeLinejoin="round" />,
    }
  }
  if (lowerName.includes('mimos')) {
    return {
      bg: '#012951',
      svg: (
        <>
          <circle cx="16" cy="16" r="8" stroke="#ecc31f" strokeWidth="2.6" />
          <circle cx="16" cy="16" r="3" fill="#ffffff" />
        </>
      ),
    }
  }
  if (lowerName.includes('perak') || lowerName.includes('digital')) {
    return {
      bg: '#0f766e',
      svg: (
        <>
          <rect x="6" y="6" width="8" height="8" rx="2" fill="#ffffff" />
          <rect x="18" y="6" width="8" height="8" rx="2" fill="#ecc31f" />
          <rect x="6" y="18" width="8" height="8" rx="2" fill="#ffffff" fillOpacity="0.6" />
          <rect x="18" y="18" width="8" height="8" rx="2" fill="#ffffff" />
        </>
      ),
    }
  }
  if (lowerName.includes('cimb')) {
    return {
      bg: '#b91c1c',
      svg: <path d="M9 10l9 6-9 6M15 10l9 6-9 6" stroke="#ffffff" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />,
    }
  }
  return null
}

export interface CompanyMarkProps {
  name?: string
  size?: number
  rounded?: string
}

export function CompanyMark({ name = '', size = 44, rounded = 'rounded-xl' }: CompanyMarkProps) {
  const brand = companyBrandSvg(name.toLowerCase())
  if (brand) {
    return (
      <span
        className={cn(
          'inline-flex shrink-0 items-center justify-center shadow-sm transition-transform duration-200 group-hover:scale-105',
          rounded,
        )}
        style={{ width: size, height: size, backgroundColor: brand.bg }}
        aria-hidden="true"
      >
        <svg viewBox="0 0 32 32" style={{ width: size * 0.62, height: size * 0.62 }} fill="none">
          {brand.svg}
        </svg>
      </span>
    )
  }
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center font-semibold company-mark transition-transform duration-200 group-hover:scale-105',
        rounded,
      )}
      style={{ width: size, height: size, '--mark': avatarColor(name), fontSize: size * 0.36 } as CSSProperties}
      aria-hidden="true"
    >
      {initials(name)}
    </span>
  )
}
