'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { Search, SlidersHorizontal, X, Building2, ChevronDown, Check, ArrowUp } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { PageHeader, EmptyState } from '@/components/ui/Primitives'
import CompanyCard from '@/components/companies/CompanyCard'
import { readyToApply } from '../../lib/helpers'
import { rankCompaniesForStudent } from '@/lib/smartCompanyMatcher'

export default function Browse() {
  const { profile, queries } = useApp()
  const studentId = profile.student_id
  const canApply = readyToApply(profile) && !queries.activeInternshipOf(studentId)
  const [search, setSearch] = useState('')
  const [field, setField] = useState('')
  const [bestFirst, setBestFirst] = useState(true)
  const [fieldMenuOpen, setFieldMenuOpen] = useState(false)
  const [showTop, setShowTop] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [hasMoreBelow, setHasMoreBelow] = useState(false)
  const fieldMenuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const updateScroll = () => {
      const y = window.scrollY || document.documentElement.scrollTop || document.body.scrollTop || 0
      const docHeight = Math.max(document.documentElement.scrollHeight, document.body.scrollHeight)
      const viewHeight = window.innerHeight || document.documentElement.clientHeight
      setShowTop(y > 220)
      setScrolled(y > 12)
      setHasMoreBelow(y + viewHeight < docHeight - 28)
    }
    updateScroll()
    window.addEventListener('scroll', updateScroll, { passive: true })
    document.addEventListener('scroll', updateScroll, { passive: true, capture: true })
    window.addEventListener('resize', updateScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', updateScroll)
      document.removeEventListener('scroll', updateScroll, { capture: true })
      window.removeEventListener('resize', updateScroll)
    }
  }, [])

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
    if (document.scrollingElement && document.scrollingElement !== document.documentElement) {
      document.scrollingElement.scrollTo({ top: 0, behavior: 'smooth' })
    }
    document.documentElement.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const all = queries.allCompanies()
  const fields: string[] = [...new Set(all.map((c: any) => c.field_of_work))].sort() as string[]

  useEffect(() => {
    if (!fieldMenuOpen) return undefined
    const handleOutside = (event: MouseEvent) => {
      if (fieldMenuRef.current && !fieldMenuRef.current.contains(event.target as Node)) {
        setFieldMenuOpen(false)
      }
    }
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setFieldMenuOpen(false)
    }
    document.addEventListener('mousedown', handleOutside)
    window.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      window.removeEventListener('keydown', handleEscape)
    }
  }, [fieldMenuOpen])

  const results = useMemo(() => {
    const q = search.trim().toLowerCase()
    return all.filter((c: any) => {
      if (field && c.field_of_work !== field) return false
      if (q) {
        const hay = `${c.company_name} ${c.field_of_work} ${c.address} ${c.description}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [all, search, field])

  const rankedResults = useMemo(() => {
    if (!bestFirst) return results.map((company: any) => ({ company, reasons: [] as string[] }))
    const ranked = rankCompaniesForStudent(
      { course: profile.course, cgpa: profile.cgpa, skills: profile.skills || [] },
      results,
    )
    return ranked.map((entry) => ({ company: entry.company, reasons: entry.reasons }))
  }, [results, bestFirst, profile])

  const hasFilters = search || field
  const clear = () => {
    setSearch('')
    setField('')
  }

  return (
    <div className="space-y-5">
      <PageHeader title="Find internships" subtitle="Browse approved host companies and apply directly." icon={Building2} />

      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search companies, fields, or locations..."
            className="input h-9 py-0 pl-9 text-xs sm:text-sm"
            aria-label="Search companies"
          />
        </div>

        <div className="relative sm:w-56" ref={fieldMenuRef}>
          <button
            type="button"
            onClick={() => setFieldMenuOpen((prev) => !prev)}
            aria-haspopup="listbox"
            aria-expanded={fieldMenuOpen}
            style={{
              backgroundColor: 'var(--input-bg)',
              borderColor: fieldMenuOpen ? 'var(--color-gold-500)' : 'var(--input-border)',
            }}
            className={`flex h-9 w-full items-center justify-between gap-2 rounded-lg border px-3 text-left text-xs transition-all duration-200 sm:text-sm cursor-pointer ${
              fieldMenuOpen
                ? 'shadow-[0_0_0_1px_var(--color-gold-500)]'
                : 'hover:border-[var(--input-border-hover)]'
            }`}
          >
            <span className={`truncate ${field ? 'font-medium text-ink' : 'text-slate-400'}`}>
              {field || 'All fields'}
            </span>
            <ChevronDown
              size={14}
              className={`shrink-0 text-muted transition-transform duration-200 ${fieldMenuOpen ? 'rotate-180' : ''}`}
            />
          </button>

          <ul
            role="listbox"
            aria-label="Filter by field"
            className={`absolute left-0 right-0 top-full z-30 mt-1.5 max-h-60 origin-top overflow-y-auto rounded-xl border border-line bg-surface py-1 shadow-[var(--shadow-pop)] transition-all duration-200 ease-out ${
              fieldMenuOpen
                ? 'pointer-events-auto scale-100 translate-y-0 opacity-100'
                : 'pointer-events-none scale-95 -translate-y-1 opacity-0'
            }`}
          >
            {['', ...fields].map((option) => {
              const isSelected = field === option
              return (
                <li key={option || '__all__'}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => {
                      setField(option)
                      setFieldMenuOpen(false)
                    }}
                    className={`flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs transition-colors sm:text-sm cursor-pointer ${
                      isSelected ? 'bg-brand-50 font-medium text-ink' : 'text-ink hover:bg-slate-50'
                    }`}
                  >
                    <span className="truncate">{option || 'All fields'}</span>
                    {isSelected && <Check size={14} className="shrink-0 text-gold-600" />}
                  </button>
                </li>
              )
            })}
          </ul>
        </div>

        <div className="flex items-center justify-end gap-2 text-xs text-muted whitespace-nowrap">
          <button
            type="button"
            onClick={() => setBestFirst((prev) => !prev)}
            className={`inline-flex h-9 items-center gap-1 rounded-lg border px-3 font-medium transition-colors cursor-pointer ${
              bestFirst ? 'border-gold-500 bg-gold-50 text-gold-700' : 'border-line text-muted hover:border-gold-500/60'
            }`}
            aria-pressed={bestFirst}
          >
            Best match
          </button>
          {hasFilters && (
            <button
              type="button"
              onClick={clear}
              className="inline-flex h-9 items-center gap-1 rounded-lg px-2.5 font-medium text-brand-600 transition-colors hover:bg-brand-50 cursor-pointer"
            >
              <X size={13} /> Clear
            </button>
          )}
        </div>
      </div>

      {results.length === 0 ? (
        <EmptyState
          icon={SlidersHorizontal}
          title="No matching companies"
          message="Try removing a filter or searching for something broader."
          action={<button onClick={clear} className="btn-secondary">Clear filters</button>}
        />
      ) : (
        <div className="relative">
          <div
            aria-hidden="true"
            className={`pointer-events-none sticky top-14 z-10 -mb-8 h-8 bg-gradient-to-b from-canvas via-canvas/70 to-transparent transition-opacity duration-300 lg:top-0 ${
              scrolled ? 'opacity-100' : 'opacity-0'
            }`}
          />
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {rankedResults.map(({ company, reasons }: any) => (
              <CompanyCard
                key={company.company_id}
                company={company}
                canApply={canApply}
                applied={queries.hasAppliedToCompany(studentId, company.company_id)}
                matchReasons={reasons}
              />
            ))}
          </div>
          <div
            aria-hidden="true"
            className={`pointer-events-none sticky bottom-0 z-10 -mt-12 h-12 bg-gradient-to-t from-canvas via-canvas/75 to-transparent transition-opacity duration-300 ${
              hasMoreBelow ? 'opacity-100' : 'opacity-0'
            }`}
          />
        </div>
      )}

      <button
        type="button"
        onClick={scrollToTop}
        aria-label="Back to top"
        title="Back to top"
        className={`fixed bottom-5 right-5 z-30 inline-flex h-9 items-center gap-1.5 rounded-full border border-line bg-surface/95 px-3.5 text-xs font-semibold text-ink shadow-[var(--shadow-pop)] backdrop-blur-md transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-gold-500/70 hover:text-gold-600 active:scale-95 cursor-pointer ${
          showTop ? 'pointer-events-auto translate-y-0 opacity-100' : 'pointer-events-none translate-y-3 opacity-0'
        }`}
      >
        <ArrowUp size={14} />
        Top
      </button>
    </div>
  )
}
