import { Star } from 'lucide-react'
import { cn } from '@/lib/helpers'

export interface RatingStarsProps {
  value?: number
  max?: number
  size?: number
  onChange?: (value: number) => void
  label?: string
  className?: string
}

export function RatingStars({ value = 0, max = 5, size = 16, onChange, label, className }: RatingStarsProps) {
  const interactive = typeof onChange === 'function'
  return (
    <span
      className={cn('inline-flex items-center gap-0.5', className)}
      role={interactive ? 'radiogroup' : undefined}
      aria-label={label}
    >
      {Array.from({ length: max }).map((_, i) => {
        const filled = i < Math.round(value)
        const star = (
          <Star
            size={size}
            className={cn(filled ? 'fill-amber-400 text-amber-400' : 'fill-slate-200 text-slate-200')}
          />
        )
        return interactive ? (
          <button
            key={i}
            type="button"
            onClick={() => onChange(i + 1)}
            data-input
            className="cursor-pointer rounded p-0.5 transition-transform duration-150 hover:scale-110"
            aria-label={`${i + 1} star${i === 0 ? '' : 's'}`}
            aria-checked={Math.round(value) === i + 1}
            role="radio"
          >
            {star}
          </button>
        ) : (
          <span key={i}>{star}</span>
        )
      })}
    </span>
  )
}
