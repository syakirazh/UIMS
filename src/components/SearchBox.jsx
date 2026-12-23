import { Search } from 'lucide-react'
import { cn } from '../lib/helpers'

// `label` is read out by screen readers; `placeholder` is what shows in the box
export default function SearchBox({ value, onChange, label, placeholder, className }) {
  return (
    <div className={cn('relative', className)}>
      <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={label}
        className="input pl-9"
      />
    </div>
  )
}
