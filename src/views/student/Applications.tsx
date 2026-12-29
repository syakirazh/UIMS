import { useState } from 'react'
import Link from 'next/link'
import { FileText, Search, Calendar, MessageSquare, Trash2, ChevronRight } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { PageHeader, StatusBadge, EmptyState, CompanyMark } from '@/components/ui/Primitives'
import FilterTabs from '@/components/ui/FilterTabs'
import ConfirmModal from '@/components/ui/ConfirmModal'
import { useToast } from '@/components/ui/Toast'
import { formatDate } from '../../lib/helpers'
import { APPLICATION_STATUS } from '../../../shared/constants'
import { useLanguage } from '@/lib/translations'

const TABS = [
  { key: 'all', labelKey: 'apps.tabAll' },
  { key: 'pending', labelKey: 'apps.tabPending' },
  { key: 'approved', labelKey: 'apps.tabApproved' },
  { key: 'rejected', labelKey: 'apps.tabClosed' },
]

const matchesTab = (status, tab) => {
  if (tab === 'all') return true
  if (tab === 'pending') return status === APPLICATION_STATUS.APPLIED || status === APPLICATION_STATUS.UNDER_REVIEW
  if (tab === 'approved') return status === APPLICATION_STATUS.APPROVED
  if (tab === 'rejected') return status === APPLICATION_STATUS.REJECTED || status === APPLICATION_STATUS.WITHDRAWN
  return true
}

export default function Applications() {
  const { profile, queries, actions } = useApp()
  const { translate: t } = useLanguage()
  const toast = useToast()
  const [tab, setTab] = useState('all')
  const [confirm, setConfirm] = useState(null)

  const apps = queries.applicationsByStudent(profile.student_id)
  const filtered = apps.filter((a) => matchesTab(a.status, tab))

  const withdraw = (a) => setConfirm({
    title: 'Withdraw this application?',
    message: `Your application to ${a.company?.company_name} will be closed. To be considered again, you would need to send a new one.`,
    label: 'Withdraw application',
    danger: true,
    run: async () => {
      const res = await actions.withdrawApplication(a.application_id)
      toast(res.ok ? 'Application withdrawn.' : res.error, res.ok ? 'info' : 'error')
    },
  })

  const canWithdraw = (s) => s === APPLICATION_STATUS.APPLIED || s === APPLICATION_STATUS.UNDER_REVIEW

  return (
    <div className="space-y-3">
      <PageHeader title={t('apps.title')} subtitle={t('apps.subtitle')} icon={FileText}>
        {apps.length > 0 && (
          <Link href="/app/browse" className="btn-primary btn-sm h-8 px-3 text-xs"><Search size={13} /> {t('apps.findMore')}</Link>
        )}
      </PageHeader>

      <FilterTabs value={tab} onChange={setTab} tabs={TABS.map((item) => ({ key: item.key, label: t(item.labelKey), count: apps.filter((a) => matchesTab(a.status, item.key)).length }))} />

      {filtered.length === 0 ? (
        <EmptyState
          icon={FileText}
          title={t('apps.emptyTitle')}
          message={t('apps.emptyDesc')}
          action={<Link href="/app/browse" className="btn-primary btn-sm h-8 px-3 text-xs">{t('student.browseCompanies')}</Link>}
        />
      ) : (
        <div className="space-y-2.5">
          {filtered.map((a) => (
            <article key={a.application_id} className="rounded-xl border border-line bg-surface px-4 py-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <CompanyMark name={a.company?.company_name} size={32} />
                  <div className="min-w-0 leading-[1.2]">
                    <Link href={`/app/company/${a.company_id}`} className="block truncate text-sm font-semibold text-ink hover:text-brand-600">
                      {a.company?.company_name}
                    </Link>
                    <p className="truncate text-[11px] text-muted">
                      {a.company?.field_of_work} <span className="ml-2 inline-flex items-center gap-1 tabular-nums"><Calendar size={11} /> {formatDate(a.date_applied)}</span>
                    </p>
                  </div>
                </div>
                <StatusBadge status={a.status} />
              </div>

              {(a.motivation || (a.review_note && !canWithdraw(a.status))) && (
                <div className="mt-2.5 space-y-1.5 border-t border-line/60 pt-2.5">
                  {a.motivation && (
                    <p className="line-clamp-2 border-l-2 border-line pl-2.5 text-xs text-muted">{a.motivation}</p>
                  )}
                  {a.review_note && !canWithdraw(a.status) && (
                    <p className="flex items-start gap-1.5 text-xs text-muted">
                      <MessageSquare size={12} className="mt-0.5 shrink-0 text-muted/70" />
                      <span><span className="font-medium text-ink">{a.status === APPLICATION_STATUS.WITHDRAWN ? 'Note:' : 'Supervisor:'}</span> {a.review_note}</span>
                    </p>
                  )}
                </div>
              )}

              <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-line/60 pt-2">
                <Link href={`/app/company/${a.company_id}`} className="inline-flex items-center gap-0.5 text-xs font-medium text-brand-600 hover:text-gold-600">
                  {t('apps.viewCompany')} <ChevronRight size={13} />
                </Link>
                {canWithdraw(a.status) && (
                  <button onClick={() => withdraw(a)} className="inline-flex items-center gap-1 text-xs font-medium text-red-600 hover:text-red-700 cursor-pointer">
                    <Trash2 size={12} /> {t('apps.withdraw')}
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      <ConfirmModal confirm={confirm} onClose={() => setConfirm(null)} />
    </div>
  )
}
