import { Monitor, Moon, Palette, Sun } from 'lucide-react'
import { cn } from '@/lib/helpers'
import { useTheme } from '@/lib/theme'

const OPTIONS = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'system', label: 'Same as device', icon: Monitor },
] as const

// Choose the theme, on My Profile for every role
export default function ThemeCard() {
  const { choice, setTheme } = useTheme()
  return (
    <fieldset className="card p-4">
      <legend className="sr-only">Theme</legend>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="flex items-center gap-1.5 text-sm font-semibold text-ink" aria-hidden="true"><Palette size={15} className="text-brand-600" /> Theme</h3>
          <p className="mt-0.5 text-xs text-muted">Saved in this browser only.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {OPTIONS.map(({ value, label, icon: Icon }) => (
            <label
              key={value}
              className={cn(
                'inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors cursor-pointer',
                choice === value ? 'border-gold-500 bg-gold-50 text-ink' : 'border-line text-muted hover:bg-slate-50 hover:text-ink',
              )}
            >
              <input type="radio" name="theme" value={value} checked={choice === value} onChange={() => setTheme(value)} className="sr-only" />
              <Icon size={14} className="shrink-0" /> {label}
            </label>
          ))}
        </div>
      </div>
    </fieldset>
  )
}
