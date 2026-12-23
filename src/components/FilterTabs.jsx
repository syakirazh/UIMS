import { cn } from '../lib/helpers'

// Row of filter buttons above a list. `tabs` is [{ key, label, count }].
export default function FilterTabs({ tabs, value, onChange }) {
  return (
    <div className="flex flex-wrap gap-2">
      {tabs.map((t) => {
        const active = t.key === value
        return (
          <button
            key={t.key}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(t.key)}
            className={cn(
              'rounded-full px-4 py-1.5 text-sm font-medium transition-colors duration-200 cursor-pointer max-sm:min-h-10',
              active ? 'bg-brand-600 text-white' : 'bg-surface text-muted ring-1 ring-inset ring-line hover:bg-slate-50',
            )}
          >
            {t.label} <span className={cn('ml-1', active && 'text-brand-100')}>{t.count}</span>
          </button>
        )
      })}
    </div>
  )
}
