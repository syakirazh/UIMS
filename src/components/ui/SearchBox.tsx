import { Search } from 'lucide-react'
import { cn } from '@/lib/helpers'

// `label` is read out by screen readers; `placeholder` is what shows in the box
export default function SearchBox({ value, onChange, label, placeholder, className }: { value: string; onChange: (value: string) => void; label: string; placeholder?: string; className?: string }) {
  return (
    <div className={cn('relative', className)}>
      <Search size={13} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-muted" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={label}
        className="input h-8 py-0 pl-8 text-xs"
      />
    </div>
  )
}
