'use client'

import Link from 'next/link'
import {
  Search, Briefcase, ArrowRight, Building2, CalendarDays, UserCheck,
} from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { PageHeader, StatusBadge, EmptyState, CompanyMark } from '@/components/ui/Primitives'
import CompanyCard from '@/components/companies/CompanyCard'
import StudentProgress from '@/components/students/StudentProgress'
import DeadlineCalendarCard from '@/components/students/DeadlineCalendarCard'
import { rankCompaniesForStudent } from '@/lib/smartCompanyMatcher'
import { INTERNSHIP_STATUS } from '../../../shared/constants'
import { formatDate, formatDateRange, isActiveInternship, primaryInternship, readyToApply } from '../../lib/helpers'
import { useLanguage } from '@/lib/translations'

function progressPct(start: string, end: string, today: string) {
  const s = new Date(start).getTime(), e = new Date(end).getTime(), now = new Date(today).getTime()
  if (now <= s) return 0
  if (now >= e) return 100
  return Math.round(((now - s) / (e - s)) * 100)
}

export default function StudentDashboard() {
  const { currentUser, profile, queries, today } = useApp()
  const { translate: t } = useLanguage()
  const studentId = profile.student_id

  const apps = queries.applicationsByStudent(studentId)
  const internships = queries.internshipsByStudent(studentId)
  const active = primaryInternship(internships)
  const placed = !!active && isActiveInternship(active as any)

  const appliedIds = new Set(apps.map((a: any) => a.company_id))
  const candidates = queries.allCompanies().filter((c: any) => !appliedIds.has(c.company_id))
  const ranked = rankCompaniesForStudent(
    { course: profile.course, cgpa: profile.cgpa, skills: profile.skills || [] },
    candidates,
  )
  const recommended = ranked.slice(0, 3).map((entry) => entry.company)

  const deadlines: Array<{ id: string; title: string; dueDate: string; category: 'application' | 'placement' | 'logbook' | 'evaluation' }> = []
  if (active && isActiveInternship(active as any)) {
    const entries = queries.logbooksForInternship(active.internship_id)
    const nextWeek = new Date(active.start_date)
    nextWeek.setDate(nextWeek.getDate() + (entries.length + 1) * 7)
    const nextWeekIso = nextWeek.toISOString().slice(0, 10)
    if (nextWeekIso <= active.end_date) {
      deadlines.push({ id: `logbook-${active.internship_id}`, title: `Week ${entries.length + 1} logbook`, dueDate: nextWeekIso, category: 'logbook' })
    }
    deadlines.push({ id: `end-${active.internship_id}`, title: 'Internship ends', dueDate: active.end_date, category: 'placement' })
    if (!active.comment) {
      deadlines.push({ id: `eval-${active.internship_id}`, title: 'Supervisor evaluation', dueDate: active.end_date, category: 'evaluation' })
    }
  }

  return (
    <div className="space-y-3">
      <PageHeader
        tabTitle={t('nav.dashboard')}
        title={t('student.welcome').replace('{name}', currentUser.name.split(' ')[0])}
        subtitle={placed ? t('student.subPlaced') : t('student.subSearch')}
      >
        {placed
          ? <Link href="/app/internship" className="btn-primary btn-sm h-8 px-3 text-xs"><Briefcase size={13} /> {t('student.viewInternship')}</Link>
          : <Link href="/app/browse" className="btn-primary btn-sm h-8 px-3 text-xs"><Search size={13} /> {t('student.findInternships')}</Link>}
      </PageHeader>

      <StudentProgress />

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
        <div className="space-y-3 lg:col-span-2">
          {active ? (
            <section className="overflow-hidden rounded-xl border border-line bg-surface">
              <div className="flex items-center justify-between border-b border-line/80 px-4 py-2.5">
                <h2 className="text-sm font-semibold text-ink">
                  {active.status === INTERNSHIP_STATUS.COMPLETED ? t('student.pastInternship') : t('student.currentInternship')}
                </h2>
                <StatusBadge status={active.status} kind="internship" />
              </div>
              <div className="p-4">
                <div className="flex items-center gap-3">
                  <CompanyMark name={active.company?.company_name} size={36} />
                  <div className="min-w-0 flex-1 leading-[1.2]">
                    <h3 className="truncate text-sm font-semibold text-ink">{active.company?.company_name}</h3>
                    <p className="truncate text-[11px] text-muted">
                      {active.company?.field_of_work}
                      {active.company?.address ? <span className="ml-2">{active.company.address}</span> : null}
                    </p>
                  </div>
                </div>
                <div className="mt-3 grid gap-1.5 text-xs text-muted sm:grid-cols-2">
                  <div className="flex items-center gap-1.5"><UserCheck size={13} className="shrink-0 text-muted" /> {t('student.supervisorLabel')} <span className="font-medium text-ink">{active.supervisorUser?.name}</span></div>
                  <div className="flex items-center gap-1.5"><CalendarDays size={13} className="shrink-0 text-muted" /> {formatDateRange(active.start_date, active.end_date)}</div>
                </div>
                {active.status === INTERNSHIP_STATUS.ONGOING && (
                  <div className="mt-3">
                    <div className="mb-1 flex justify-between text-[11px] text-muted">
                      <span>{t('student.timelineProgress')}</span><span className="font-medium tabular-nums text-ink">{progressPct(active.start_date, active.end_date, today)}%</span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-emerald-600 transition-all duration-500 ease-out"
                        style={{ width: `${progressPct(active.start_date, active.end_date, today)}%` }}
                      />
                    </div>
                  </div>
                )}
                <div className="mt-3 flex justify-end border-t border-line/60 pt-2.5">
                  <Link href="/app/internship" className="inline-flex items-center gap-1 text-xs font-medium text-brand-600 transition-colors hover:text-gold-600">
                    {t('student.viewDetails')} <ArrowRight size={12} />
                  </Link>
                </div>
              </div>
            </section>
          ) : (
            <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface px-4 py-3.5">
              <div className="flex min-w-0 items-center gap-3">
                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                  <Briefcase size={15} />
                </span>
                <div className="min-w-0 leading-[1.2]">
                  <h2 className="text-sm font-semibold text-ink">{t('student.noActiveTitle')}</h2>
                  <p className="text-[11px] text-muted">{t('student.noActiveDesc')}</p>
                </div>
              </div>
              <Link href="/app/browse" className="btn-primary btn-sm h-8 shrink-0 px-3 text-xs">
                <Search size={12} /> {t('student.browseCompanies')}
              </Link>
            </section>
          )}

          <section className="overflow-hidden rounded-xl border border-line bg-surface">
            <div className="flex items-center justify-between border-b border-line/80 px-4 py-2.5">
              <h2 className="text-sm font-semibold text-ink">{t('student.recentApps')}</h2>
              <Link href="/app/applications" className="inline-flex items-center gap-1 text-xs font-medium text-brand-600 hover:text-gold-600">
                {t('student.viewAll')} <ArrowRight size={12} />
              </Link>
            </div>
            {apps.length === 0 ? (
              <p className="px-4 py-6 text-center text-xs text-muted">{t('student.noAppsYet')}</p>
            ) : (
              <ul className="divide-y divide-line/60">
                {apps.slice(0, 4).map((a: any) => (
                  <li key={a.application_id} className="flex items-center gap-2.5 px-4 py-2.5 transition-colors hover:bg-slate-50/70">
                    <CompanyMark name={a.company?.company_name} size={28} />
                    <div className="min-w-0 flex-1 leading-[1.2]">
                      <p className="truncate text-xs font-medium text-ink">{a.company?.company_name}</p>
                      <p className="truncate text-[11px] text-muted">
                        {a.company?.field_of_work} <span className="ml-1.5 tabular-nums">{formatDate(a.date_applied)}</span>
                      </p>
                    </div>
                    <StatusBadge status={a.status} />
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface px-4 py-3">
            <div className="min-w-0 leading-[1.2]">
              <h2 className="text-xs font-semibold text-ink">{t('student.resumeStatus')}</h2>
              <p className="mt-0.5 text-xs text-muted">
                {profile.resume?.status === 'approved'
                  ? t('student.resumeApproved')
                  : profile.resume?.status === 'submitted'
                    ? t('student.resumePending')
                    : t('student.resumeMissing')}
              </p>
            </div>
            <Link href="/app/profile" className="btn-secondary btn-sm h-7 shrink-0 px-2.5 text-xs">
              {t('student.manageResume')}
            </Link>
          </section>
        </div>

        <div className="space-y-3">
          {deadlines.length > 0 && <DeadlineCalendarCard deadlines={deadlines} />}
          <section className="overflow-hidden rounded-xl border border-line bg-surface">
            <div className="flex items-center justify-between border-b border-line/80 px-4 py-2.5">
              <h2 className="text-sm font-semibold text-ink">{t('student.suggestedCompanies')}</h2>
              <Link href="/app/browse" className="inline-flex items-center gap-1 text-xs font-medium text-brand-600 hover:text-gold-600">
                {t('student.seeAll')} <ArrowRight size={12} />
              </Link>
            </div>
            {recommended.length === 0 ? (
              <p className="px-4 py-6 text-center text-xs text-muted">{t('student.allApplied')}</p>
            ) : (
              <ul className="divide-y divide-line/60">
                {recommended.map((c: any) => (
                  <li key={c.company_id}>
                    <Link
                      href={`/app/company/${c.company_id}`}
                      className="group flex items-center gap-2.5 px-4 py-2.5 transition-colors hover:bg-slate-50/70"
                    >
                      <CompanyMark name={c.company_name} size={28} />
                      <div className="min-w-0 flex-1 leading-[1.2]">
                        <p className="truncate text-xs font-medium text-ink group-hover:text-brand-600">{c.company_name}</p>
                        <p className="truncate text-[11px] text-muted">{c.field_of_work}</p>
                      </div>
                      <ArrowRight size={13} className="shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-brand-600" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  )
}
