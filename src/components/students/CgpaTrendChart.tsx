'use client'

import { useEffect, useId, useRef, useState } from 'react'

export interface SemesterRecord {
  semesterLabel: string
  gpa: number
  cgpa: number
}

interface CgpaTrendChartProps {
  records: SemesterRecord[]
}

function getScoreTone(value: number) {
  if (value >= 3.5) {
    return {
      stroke: '#10b981',
      text: 'text-emerald-700',
      badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      label: 'Good',
    }
  }
  if (value >= 2.5) {
    return {
      stroke: '#d97706',
      text: 'text-amber-800',
      badge: 'bg-amber-50 text-amber-800 border-amber-200',
      label: 'Fair',
    }
  }
  return {
    stroke: '#ef4444',
    text: 'text-red-600',
    badge: 'bg-red-50 text-red-600 border-red-200',
    label: 'Needs focus',
  }
}

function semesterOrder(label: string) {
  const m = String(label || '').match(/\bSem\s*(\d+)/i)
  return m ? Number(m[1]) : Number.MAX_SAFE_INTEGER
}

function shortSemesterLabel(label: string) {
  const m = String(label || '').match(/\bSem\s*(\d+)/i)
  return m ? `Sem ${m[1]}` : label
}

export default function CgpaTrendChart({ records }: CgpaTrendChartProps) {
  const gradientId = useId().replace(/:/g, '')
  const wrapRef = useRef<HTMLDivElement>(null)
  const [chartWidth, setChartWidth] = useState(720)
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null)

  useEffect(() => {
    const el = wrapRef.current
    if (!el) return undefined
    const update = () => {
      const next = Math.max(300, Math.round(el.clientWidth))
      setChartWidth(next)
    }
    update()
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(update) : null
    observer?.observe(el)
    window.addEventListener('resize', update, { passive: true })
    return () => {
      observer?.disconnect()
      window.removeEventListener('resize', update)
    }
  }, [])

  const graded = (records || [])
    .filter((r) => Number.isFinite(r.cgpa) && r.cgpa > 0)
    .slice()
    .sort((a, b) => semesterOrder(a.semesterLabel) - semesterOrder(b.semesterLabel))

  if (graded.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-line bg-canvas/50 px-4 py-4">
        <h3 className="text-sm font-semibold text-ink">CGPA trend</h3>
        <p className="mt-1 text-xs text-muted">
          Semester-by-semester GPA and CGPA history will appear here once synced.
        </p>
      </div>
    )
  }

  const latest = graded[graded.length - 1]
  const tone = getScoreTone(latest.cgpa)

  const minVal = Math.min(...graded.map((r) => r.cgpa))
  const axisMax = 4.0
  const axisMin = Math.max(0, Math.floor((minVal - 0.35) * 2) / 2)
  const range = Math.max(0.5, axisMax - axisMin)

  const ticks: number[] = []
  const step = range <= 1.0 ? 0.25 : range <= 2.0 ? 0.5 : 1.0
  for (let v = axisMax; v >= axisMin - 0.001; v -= step) {
    ticks.push(Number(v.toFixed(2)))
  }

  const width = chartWidth
  const height = 160
  const padLeft = 44
  const padRight = 24
  const padTop = 26
  const padBottom = 26
  const innerPadX = Math.min(28, Math.max(16, (width - padLeft - padRight) * 0.06))
  const usableWidth = Math.max(120, width - padLeft - padRight - innerPadX * 2)
  const usableHeight = height - padTop - padBottom

  const pointFor = (value: number, index: number) => {
    const x = graded.length === 1
      ? padLeft + innerPadX + usableWidth / 2
      : padLeft + innerPadX + (index / (graded.length - 1)) * usableWidth
    const clamped = Math.max(axisMin, Math.min(axisMax, value))
    const y = padTop + ((axisMax - clamped) / range) * usableHeight
    return { x, y }
  }

  const points = graded.map((record, index) => ({
    ...pointFor(record.cgpa, index),
    record,
    index,
    shortLabel: shortSemesterLabel(record.semesterLabel),
  }))

  const baselineY = padTop + usableHeight
  const linePath = points
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' ')
  const areaPath = points.length > 1
    ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${baselineY.toFixed(1)} L ${points[0].x.toFixed(1)} ${baselineY.toFixed(1)} Z`
    : ''

  const hovered = hoveredIdx !== null ? points[hoveredIdx] : null
  const tooltipLeftPct = hovered ? Math.min(82, Math.max(18, (hovered.x / width) * 100)) : 50

  return (
    <div className="rounded-xl border border-line bg-surface px-4 py-3.5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-baseline gap-2">
          <h3 className="text-sm font-semibold text-ink">CGPA trend</h3>
          <span className="text-xs text-muted">
            {graded.length} semester{graded.length === 1 ? '' : 's'}
          </span>
        </div>
        <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-semibold tabular-nums ${tone.badge}`}>
          {latest.cgpa.toFixed(2)}
        </span>
      </div>

      <div ref={wrapRef} className="relative mt-2 w-full">
        {hovered && (
          <div
            style={{ left: `${tooltipLeftPct}%` }}
            className="pointer-events-none absolute -top-1 z-20 -translate-x-1/2 -translate-y-full rounded-lg border border-line bg-surface px-3 py-2 shadow-[var(--shadow-pop)] transition-all duration-150"
          >
            <p className="whitespace-nowrap text-[11px] font-semibold text-ink">
              {hovered.record.semesterLabel}
            </p>
            <div className="mt-1 flex items-center gap-3 text-[11px] tabular-nums">
              <span className="text-muted">
                CGPA <strong className={getScoreTone(hovered.record.cgpa).text}>{hovered.record.cgpa.toFixed(2)}</strong>
              </span>
              {hovered.record.gpa > 0 && (
                <span className="text-muted">
                  GPA <strong className="text-ink">{hovered.record.gpa.toFixed(2)}</strong>
                </span>
              )}
            </div>
          </div>
        )}

        <svg
          width="100%"
          height={height}
          viewBox={`0 0 ${width} ${height}`}
          className="block w-full select-none"
          role="img"
          aria-label={`CGPA trend across ${graded.length} semester${graded.length === 1 ? '' : 's'}, latest ${latest.cgpa.toFixed(2)}`}
          onMouseLeave={() => setHoveredIdx(null)}
        >
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={tone.stroke} stopOpacity="0.18" />
              <stop offset="100%" stopColor={tone.stroke} stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {ticks.map((tick) => {
            const y = padTop + ((axisMax - tick) / range) * usableHeight
            return (
              <g key={tick}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="var(--color-line)"
                  strokeOpacity="0.75"
                  strokeDasharray="3 4"
                />
                <text
                  x={padLeft - 8}
                  y={y + 3.5}
                  textAnchor="end"
                  fontSize="10.5"
                  fill="var(--color-muted)"
                  className="tabular-nums"
                >
                  {tick.toFixed(2)}
                </text>
              </g>
            )
          })}

          {areaPath && <path d={areaPath} fill={`url(#${gradientId})`} />}

          {hovered && (
            <line
              x1={hovered.x}
              y1={padTop}
              x2={hovered.x}
              y2={baselineY}
              stroke={getScoreTone(hovered.record.cgpa).stroke}
              strokeOpacity="0.4"
              strokeDasharray="3 3"
            />
          )}

          {points.length > 1 && (
            <path
              d={linePath}
              fill="none"
              stroke={tone.stroke}
              strokeWidth="2.25"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {points.map((pt) => {
            const ptTone = getScoreTone(pt.record.cgpa)
            const isHovered = hoveredIdx === pt.index
            const hitWidth = points.length === 1 ? usableWidth : Math.max(48, usableWidth / points.length)
            return (
              <g
                key={pt.record.semesterLabel}
                className="cursor-pointer"
                onMouseEnter={() => setHoveredIdx(pt.index)}
                onClick={() => setHoveredIdx(pt.index)}
                onFocus={() => setHoveredIdx(pt.index)}
                onBlur={() => setHoveredIdx(null)}
              >
                <rect
                  x={Math.max(0, pt.x - hitWidth / 2)}
                  y={0}
                  width={hitWidth}
                  height={height}
                  fill="transparent"
                />
                <text
                  x={pt.x}
                  y={pt.y - 11}
                  textAnchor="middle"
                  fontSize="10.5"
                  fontWeight="600"
                  fill="var(--color-ink)"
                  className="tabular-nums"
                >
                  {pt.record.cgpa.toFixed(2)}
                </text>
                {isHovered && (
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r="9"
                    fill={ptTone.stroke}
                    fillOpacity="0.18"
                  />
                )}
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isHovered ? 5.5 : 4.5}
                  fill={ptTone.stroke}
                  stroke="var(--color-surface)"
                  strokeWidth="2"
                  style={{ transition: 'r 150ms ease' }}
                />
                <text
                  x={pt.x}
                  y={height - 6}
                  textAnchor="middle"
                  fontSize="10.5"
                  fontWeight={isHovered ? '600' : '400'}
                  fill={isHovered ? 'var(--color-ink)' : 'var(--color-muted)'}
                >
                  {pt.shortLabel}
                </text>
              </g>
            )
          })}
        </svg>
      </div>
    </div>
  )
}
