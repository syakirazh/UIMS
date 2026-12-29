import { Moon, Sun } from 'lucide-react'
import { cn } from '@/lib/helpers'
import { useTheme } from '@/lib/theme'

// Switches between light and dark, on every page
export default function ThemeButton({ className }: { className?: string }) {
  const { dark, setTheme } = useTheme()
  const label = dark ? 'Switch to light theme' : 'Switch to dark theme'
  const Icon = dark ? Sun : Moon
  return (
    <button
      type="button"
      onClick={() => setTheme(dark ? 'light' : 'dark')}
      className={cn('inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-transparent text-muted transition-colors hover:border-line hover:bg-slate-100 hover:text-ink cursor-pointer', className)}
      aria-label={label}
      title={label}
    >
      <Icon size={16} />
    </button>
  )
}
