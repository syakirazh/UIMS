'use client'

import { ShieldCheck } from 'lucide-react'
import { useLanguage } from '@/lib/translations'

interface PdpaNoticeCardProps {
  consentTimestamp?: string | null
  onAccept?: () => void
}

export default function PdpaNoticeCard({ consentTimestamp, onAccept }: PdpaNoticeCardProps) {
  const { translate } = useLanguage()
  return (
    <section aria-label="Privacy and PDPA notice">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h3 className="flex items-center gap-1.5 text-xs font-semibold text-ink">
            <ShieldCheck size={13} className="text-muted" /> {translate('label.privacy')}
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            {translate('privacy.body')}{' '}
            {consentTimestamp
              ? `${translate('privacy.recorded')} ${new Date(consentTimestamp).toLocaleDateString('en-MY')}.`
              : translate('privacy.fallback')}
          </p>
        </div>
        {!consentTimestamp && onAccept && (
          <button type="button" onClick={onAccept} className="btn-secondary btn-sm shrink-0">
            {translate('action.acknowledge')}
          </button>
        )}
      </div>
    </section>
  )
}
