import { cn } from '@/lib/helpers'

const CASE = 'M36 54H164A26 26 0 0 1 190 80V160A26 26 0 0 1 164 186H36A26 26 0 0 1 10 160V80A26 26 0 0 1 36 54Z'
const HANDLE = 'M66 60V42A18 18 0 0 1 84 24H116A18 18 0 0 1 134 42V60'
const LEFT_PAGE = 'M95 96C78 82 56 80 36 86V152C56 146 78 148 95 162Z'
const RIGHT_PAGE = 'M105 96C122 82 144 80 164 86V152C144 146 122 148 105 162Z'
const WORDMARK = 'M36.2 81.2Q27.4 81.2 20.5 77.5Q13.6 73.8 9.65 67.35Q5.7 60.9 5.7 52.7V5.5H21.2V51.7Q21.2 56.1 23.15 59.65Q25.1 63.2 28.5 65.2Q31.9 67.2 36.2 67.2Q40.6 67.2 43.95 65.2Q47.3 63.2 49.25 59.65Q51.2 56.1 51.2 51.7V5.5H66.7V52.7Q66.7 60.9 62.75 67.35Q58.8 73.8 51.9 77.5Q45 81.2 36.2 81.2ZM76 80V5.5H91.5V80ZM101.7 80V5.5H116.7L144.6 42.5H137.6L164.7 5.5H179.7V80H164.2V22.6L170.4 24L141.7 61H139.7L112 24L117.2 22.6V80ZM217 81.2Q210 81.2 203.85 78.65Q197.7 76.1 193.25 71.4Q188.8 66.7 186.6 60.3L199.3 54.6Q202.1 60.7 207.05 64.2Q212 67.7 218 67.7Q221.2 67.7 223.5 66.7Q225.8 65.7 227.1 63.95Q228.4 62.2 228.4 59.8Q228.4 57.2 226.8 55.35Q225.2 53.5 221.8 52.4L207.2 47.6Q198.3 44.7 193.8 39.35Q189.3 34 189.3 26.5Q189.3 19.9 192.55 14.9Q195.8 9.9 201.65 7.1Q207.5 4.3 215.1 4.3Q221.8 4.3 227.5 6.6Q233.2 8.9 237.35 13.1Q241.5 17.3 243.6 23.2L231 28.9Q228.9 23.7 224.7 20.75Q220.5 17.8 215.1 17.8Q212 17.8 209.6 18.8Q207.2 19.8 205.9 21.65Q204.6 23.5 204.6 25.9Q204.6 28.5 206.3 30.45Q208 32.4 211.4 33.5L225.7 38.1Q234.7 41 239.15 46.2Q243.6 51.4 243.6 58.9Q243.6 65.4 240.2 70.45Q236.8 75.5 230.85 78.35Q224.9 81.2 217 81.2Z'

export interface LogoProps {
  variant?: 'light' | 'dark'
  showText?: boolean
  className?: string
}

export function Logo({ variant = 'light', showText = true, className }: LogoProps) {
  const light = variant === 'light'
  const markColor = light ? '#ecc31f' : 'var(--logo-mark)'
  return (
    <span className={cn('inline-flex items-center gap-2 whitespace-nowrap', className)}>
      <svg width="24" height="22" viewBox="-4 8 208 186" className="block shrink-0" aria-hidden="true">
        <path d={HANDLE} fill="none" stroke={markColor} strokeWidth="16" />
        <path d={CASE + LEFT_PAGE + RIGHT_PAGE} fill={markColor} fillRule="evenodd" />
        {!light && <path d={LEFT_PAGE} fill="var(--logo-left-page)" />}
        {!light && <path d={RIGHT_PAGE} fill="var(--logo-right-page)" />}
      </svg>
      {showText && (
        <svg width="46" height="15" viewBox="5 4 239 78" className="block shrink-0 translate-y-[0.5px]" aria-hidden="true">
          <path d={WORDMARK} fill={light ? '#ffffff' : 'var(--logo-text)'} />
        </svg>
      )}
    </span>
  )
}
