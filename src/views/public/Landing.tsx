'use client'

import Link from 'next/link'
import { ArrowRight, LogIn, Search, FileCheck2, ShieldCheck } from 'lucide-react'
import LogoLink from '@/components/layout/LogoLink'
import ThemeButton from '@/components/theme/ThemeButton'
import LanguageToggle from '@/components/theme/LanguageToggle'
import FeaturedCompanyCarousel from '@/components/companies/FeaturedCompanyCarousel'
import { useApp } from '../../context/AppContext'
import { DEPARTMENTS } from '../../../shared/constants'
import { usePageTitle } from '../../lib/usePageTitle'

export default function Landing() {
  usePageTitle()
  const { stats } = useApp()

  return (
    <div className="min-h-screen bg-canvas transition-colors duration-300">
      <header className="sticky top-0 z-30 border-b border-line/80 bg-surface/85 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
          <LogoLink variant="dark" className="max-[400px]:[&_[data-tagline]]:hidden" />
          <div className="flex items-center gap-1">
            <LanguageToggle />
            <ThemeButton />
            <Link
              href="/login"
              aria-label="Sign in"
              title="Sign in"
              className="btn-primary ml-1 h-8 w-8 p-0"
            >
              <LogIn size={15} />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero fits comfortably inside one laptop viewport */}
      <section className="mx-auto flex min-h-[calc(100dvh-3.5rem)] max-w-6xl items-center px-4 py-8 sm:px-6">
        <div className="grid w-full items-center gap-10 lg:grid-cols-12">
          <div className="animate-fade-in lg:col-span-7">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">
              Universiti Sultan Azlan Shah
            </p>
            <h1 className="mt-3 font-display text-3xl font-bold leading-[1.14] tracking-tight text-ink sm:text-4xl lg:text-[42px]">
              Where campus ends,{' '}
              <span className="underline decoration-gold-300 decoration-[3px] underline-offset-[5px]">
                your career begins
              </span>
              .
            </h1>
            <p className="mt-4 max-w-lg text-sm leading-relaxed text-muted sm:text-base">
              Discover approved Malaysian host companies, apply with your university profile, and
              stay aligned with your academic supervisor from offer to completion.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link href="/login" className="btn-primary h-10 px-5 text-sm transition-transform duration-200 hover:-translate-y-0.5">
                Explore internships <ArrowRight size={15} />
              </Link>
              <Link href="/login" className="btn-secondary h-10 px-5 text-sm transition-transform duration-200 hover:-translate-y-0.5">
                Sign in
              </Link>
            </div>

            <dl className="mt-9 grid max-w-md grid-cols-2 gap-x-6 gap-y-4 border-t border-line pt-5 sm:grid-cols-4">
              <div>
                <dt className="text-[11px] text-muted">Companies</dt>
                <dd className="mt-0.5 font-display text-xl font-bold text-ink">{stats.companies}</dd>
              </div>
              <div>
                <dt className="text-[11px] text-muted">Open spots</dt>
                <dd className="mt-0.5 font-display text-xl font-bold text-ink">{stats.openSlots}</dd>
              </div>
              <div>
                <dt className="text-[11px] text-muted">Placed</dt>
                <dd className="mt-0.5 font-display text-xl font-bold text-ink">{stats.placed}</dd>
              </div>
              <div>
                <dt className="text-[11px] text-muted">Faculties</dt>
                <dd className="mt-0.5 font-display text-xl font-bold text-ink">{DEPARTMENTS.length}</dd>
              </div>
            </dl>
          </div>

          <div className="animate-fade-in lg:col-span-5">
            <FeaturedCompanyCarousel />
          </div>
        </div>
      </section>

      <section className="border-y border-line bg-surface">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:py-16">
          <div className="grid gap-10 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">How it works</p>
              <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
                Simple for students, clear for lecturers.
              </h2>
            </div>
            <div className="divide-y divide-line lg:col-span-8">
              {[
                {
                  step: '01',
                  icon: Search,
                  title: 'Browse verified openings',
                  copy: 'Compare real monthly allowances, team sizes, and student reviews before choosing where to apply.',
                },
                {
                  step: '02',
                  icon: FileCheck2,
                  title: 'Apply in one place',
                  copy: 'Upload your approved resume once and follow each application from submission to supervisor review.',
                },
                {
                  step: '03',
                  icon: ShieldCheck,
                  title: 'Start with confidence',
                  copy: 'Get placed officially, submit weekly logbooks, and generate your placement confirmation letter.',
                },
              ].map((row) => {
                const Icon = row.icon
                return (
                  <div
                    key={row.step}
                    className="group flex items-start gap-4 py-5 transition-colors duration-200 first:pt-0 last:pb-0"
                  >
                    <span
                      className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-transform duration-200 group-hover:scale-105"
                      style={{
                        backgroundColor: 'var(--step-icon-bg)',
                        color: 'var(--step-icon-ink)',
                        borderColor: 'var(--step-icon-border)',
                      }}
                    >
                      <Icon size={16} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <h3 className="text-base font-semibold text-ink">{row.title}</h3>
                      <p className="mt-1 max-w-xl text-sm leading-relaxed text-muted">{row.copy}</p>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div
          className="flex flex-col items-start justify-between gap-6 rounded-2xl border px-7 py-9 transition-colors duration-300 sm:flex-row sm:items-center sm:px-10"
          style={{
            backgroundColor: 'var(--cta-bg)',
            borderColor: 'var(--cta-border)',
          }}
        >
          <div>
            <h2 className="font-display text-xl font-bold sm:text-2xl" style={{ color: 'var(--cta-ink)' }}>
              Ready for your internship semester?
            </h2>
            <p className="mt-1 text-sm" style={{ color: 'var(--cta-muted)' }}>
              Sign in with your university account to view all open placements.
            </p>
          </div>
          <Link href="/login" className="btn-primary h-10 shrink-0 px-5 text-sm">
            Get started <ArrowRight size={15} />
          </Link>
        </div>
      </section>

      <footer className="border-t border-line bg-surface">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <div className="grid gap-8 md:grid-cols-3">
            <div>
              <LogoLink variant="dark" />
              <p className="mt-2.5 max-w-xs text-sm leading-relaxed text-muted">
                The internship placement and supervision portal for Universiti Sultan Azlan Shah.
              </p>
            </div>
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-ink">Portal</h3>
              <ul className="mt-2.5 space-y-2 text-sm text-muted">
                <li><Link href="/login" className="hover:text-ink">Sign in</Link></li>
                <li><Link href="/login" className="hover:text-ink">Student access</Link></li>
                <li><Link href="/app/browse" className="hover:text-ink">Host companies</Link></li>
              </ul>
            </div>
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-ink">Universiti Sultan Azlan Shah</h3>
              <p className="mt-2.5 text-sm leading-relaxed text-muted">
                Bukit Chandan, 33000 Bandar DiRaja, Kuala Kangsar, Perak Darul Ridzuan.
              </p>
              <p className="mt-1 text-sm text-muted">Tel: 05-773 2323</p>
            </div>
          </div>
          <div className="mt-8 flex flex-col items-center justify-between gap-2 border-t border-line pt-5 text-xs text-muted sm:flex-row">
            <p>© 2026 Universiti Sultan Azlan Shah</p>
            <p>Industrial Training Portal</p>
          </div>
        </div>
      </footer>
    </div>
  )
}
