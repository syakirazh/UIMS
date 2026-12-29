'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { MapPin, Users, ArrowRight } from 'lucide-react'

interface ShowcaseCompany {
  id: 'technova' | 'maybank' | 'grab' | 'perak'
  name: string
  field: string
  location: string
  size: string
  openings: number
  allowance: string
  summary: string
}

function CompanyBrandMark({ id }: { id: ShowcaseCompany['id'] }) {
  if (id === 'maybank') {
    return (
      <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#f4c430]" aria-hidden="true">
        <svg viewBox="0 0 32 32" className="h-6 w-6" fill="none">
          <path
            d="M7 24V8h4.2l4.8 7.5L20.8 8H25v16h-3.8V13.6L16 21.4l-5.2-7.8V24H7z"
            fill="#012142"
          />
        </svg>
      </span>
    )
  }
  if (id === 'grab') {
    return (
      <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#00b14f]" aria-hidden="true">
        <svg viewBox="0 0 32 32" className="h-6 w-6" fill="none">
          <path d="M22 10.5A8 8 0 1 0 24 16h-7" stroke="#ffffff" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
    )
  }
  if (id === 'perak') {
    return (
      <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#0f766e]" aria-hidden="true">
        <svg viewBox="0 0 32 32" className="h-6 w-6" fill="none">
          <rect x="6" y="6" width="8" height="8" rx="2" fill="#ffffff" />
          <rect x="18" y="6" width="8" height="8" rx="2" fill="#ecc31f" />
          <rect x="6" y="18" width="8" height="8" rx="2" fill="#ffffff" fillOpacity="0.6" />
          <rect x="18" y="18" width="8" height="8" rx="2" fill="#ffffff" />
        </svg>
      </span>
    )
  }
  // TechNova Solutions
  return (
    <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#1565c0]" aria-hidden="true">
      <svg viewBox="0 0 32 32" className="h-6 w-6" fill="none">
        <path d="M16 6l9 5.2v9.6L16 26l-9-5.2v-9.6L16 6z" stroke="#ffffff" strokeWidth="2.6" strokeLinejoin="round" />
        <path d="M16 6v20M7 11.2l9 5.3 9-5.3" stroke="#ecc31f" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  )
}

const SHOWCASE_COMPANIES: ShowcaseCompany[] = [
  {
    id: 'technova',
    name: 'TechNova Solutions',
    field: 'Software Development',
    location: 'Cyberjaya, Selangor',
    size: '120 employees',
    openings: 5,
    allowance: 'RM 1,200 - 1,500 / month',
    summary: 'Build real web apps alongside senior engineers with weekly mentorship.',
  },
  {
    id: 'maybank',
    name: 'Maybank Digital',
    field: 'FinTech & Data',
    location: 'Kuala Lumpur',
    size: '500+ employees',
    openings: 4,
    allowance: 'RM 1,000 - 1,400 / month',
    summary: 'Work on mobile banking tools, analytics dashboards, and cloud services.',
  },
  {
    id: 'grab',
    name: 'Grab Malaysia',
    field: 'Product & Engineering',
    location: 'Petaling Jaya, Selangor',
    size: '1,000+ employees',
    openings: 3,
    allowance: 'RM 1,500 - 1,800 / month',
    summary: 'Join fast-moving product teams solving everyday transport and delivery challenges.',
  },
  {
    id: 'perak',
    name: 'Perak Digital Hub',
    field: 'UI/UX & Multimedia',
    location: 'Ipoh, Perak',
    size: '65 employees',
    openings: 6,
    allowance: 'RM 800 - 1,100 / month',
    summary: 'Hands-on design, content creation, and front-end web projects close to campus.',
  },
]

const ROTATE_INTERVAL_MS = 5000

export default function FeaturedCompanyCarousel() {
  const [activeIndex, setActiveIndex] = useState(0)
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    if (paused) return undefined
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % SHOWCASE_COMPANIES.length)
    }, ROTATE_INTERVAL_MS)
    return () => clearInterval(timer)
  }, [paused])

  return (
    <div
      className="card overflow-hidden p-5 transition-shadow duration-300 hover:shadow-[var(--shadow-pop)]"
      aria-live="polite"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="overflow-hidden">
        <div
          className="flex will-change-transform"
          style={{
            transform: `translate3d(-${activeIndex * 100}%, 0, 0)`,
            transition: 'transform 700ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          {SHOWCASE_COMPANIES.map((company, idx) => {
            const isActive = idx === activeIndex
            return (
              <div
                key={company.id}
                aria-hidden={!isActive}
                className="w-full shrink-0 pr-1"
                style={{
                  opacity: isActive ? 1 : 0.35,
                  transition: 'opacity 500ms ease',
                }}
              >
                <div className="flex items-center justify-between">
                  <CompanyBrandMark id={company.id} />
                  <span className="text-xs font-medium text-emerald-700">
                    {company.openings} openings
                  </span>
                </div>

                <h3 className="mt-4 text-base font-semibold text-ink">{company.name}</h3>
                <p className="text-xs text-muted">{company.field}</p>

                <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin size={13} /> {company.location}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Users size={13} /> {company.size}
                  </span>
                </div>

                <p className="mt-3 text-sm leading-relaxed text-muted">
                  {company.summary}
                </p>

                <div className="mt-4 flex items-center justify-between border-t border-line pt-3.5">
                  <span className="text-xs font-medium text-muted">{company.allowance}</span>
                  <Link
                    href="/login"
                    tabIndex={isActive ? 0 : -1}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 transition-transform duration-200 hover:translate-x-0.5 hover:underline"
                  >
                    See details <ArrowRight size={13} />
                  </Link>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      <div className="mt-4 flex items-center gap-1.5" role="tablist" aria-label="Featured host companies">
        {SHOWCASE_COMPANIES.map((item, idx) => {
          const isActive = idx === activeIndex
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-label={`Show ${item.name}`}
              onClick={() => setActiveIndex(idx)}
              className={`h-1.5 rounded-full transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer ${
                isActive ? 'w-7 bg-gold-500' : 'w-1.5 bg-slate-200 hover:bg-slate-300'
              }`}
            />
          )
        })}
      </div>
    </div>
  )
}
