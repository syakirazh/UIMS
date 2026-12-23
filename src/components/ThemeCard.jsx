import { Monitor, Moon, Palette, Sun } from 'lucide-react'
import { cn } from '../lib/helpers'
import { useTheme } from '../lib/theme'

const OPTIONS = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'system', label: 'Same as device', icon: Monitor },
]

// Choose the theme, on My Profile for every role
export default function ThemeCard() {
  const { choice, setTheme } = useTheme()
  return (
    <fieldset className="card p-6">
      <legend className="sr-only">Theme</legend>
      <h3 className="flex items-center gap-2 font-semibold text-ink" aria-hidden="true"><Palette size={18} className="text-brand-600" /> Theme</h3>
      <p className="mt-1 text-sm text-muted">This changes UIMS for you only, and is remembered in this browser.</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        {OPTIONS.map(({ value, label, icon: Icon }) => (
          <label
            key={value}
            className={cn(
              'flex items-center gap-3 rounded-lg border px-4 py-3 text-sm font-medium transition-colors cursor-pointer',
              choice === value ? 'border-brand-600 bg-brand-50 text-brand-700' : 'border-line text-ink hover:bg-slate-50',
            )}
          >
            <input type="radio" name="theme" value={value} checked={choice === value} onChange={() => setTheme(value)} className="accent-brand-600" />
            <Icon size={18} className="shrink-0" /> {label}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
