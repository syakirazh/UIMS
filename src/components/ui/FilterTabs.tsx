import { cn } from '@/lib/helpers'

// Row of filter buttons above a list. `tabs` is [{ key, label, count }].
export default function FilterTabs({ tabs, value, onChange }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {tabs.map((t) => {
        const active = t.key === value
        return (
          <button
            key={t.key}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(t.key)}
            className={cn(
              'inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors duration-200 cursor-pointer',
              active
                ? 'border-brand-600 bg-brand-600 text-white'
                : 'border-line bg-surface text-muted hover:border-gold-500/60 hover:text-ink',
            )}
          >
            <span>{t.label}</span>
            <span className={cn('tabular-nums', active ? 'text-white/80' : 'text-muted')}>{t.count}</span>
          </button>
        )
      })}
    </div>
  )
}
