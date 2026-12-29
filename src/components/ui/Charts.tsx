// Lightweight dependency-free SVG charts.

export function DonutChart({ data = [], size = 168, stroke = 22, centerLabel, centerValue }) {
  const total = data.reduce((s, d) => s + d.value, 0) || 1
  const r = size / 2 - stroke / 2
  const circ = 2 * Math.PI * r
  let offset = 0

  return (
    <div className="flex items-center gap-6">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="shrink-0 -rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" className="stroke-slate-100" strokeWidth={stroke} />
        {data.map((d) => {
          const len = (d.value / total) * circ
          const seg = (
            <circle
              key={d.label}
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              style={{ stroke: d.color }}
              strokeWidth={stroke}
              strokeDasharray={`${len} ${circ - len}`}
              strokeDashoffset={-offset}
              strokeLinecap="butt"
            />
          )
          offset += len
          return seg
        })}
      </svg>
      <div className="space-y-2">
        {centerValue !== undefined && (
          <div className="mb-3">
            <p className="font-display text-2xl font-bold text-ink">{centerValue}</p>
            <p className="text-xs text-muted">{centerLabel}</p>
          </div>
        )}
        {data.map((d) => (
          <div key={d.label} className="flex items-center gap-2 text-sm">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: d.color }} />
            <span className="text-muted">{d.label}</span>
            <span className="ml-auto font-semibold text-ink">{d.value}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

export function BarList({ data = [], color = 'var(--background-color-brand-600)', valueSuffix = '' }) {
  const max = Math.max(...data.map((d) => d.value), 1)
  return (
    <div className="space-y-3">
      {data.map((d) => (
        <div key={d.label}>
          <div className="mb-1 flex items-center justify-between text-sm">
            <span className="truncate pr-2 text-slate-600">{d.label}</span>
            <span className="font-semibold text-ink">{d.value}{valueSuffix}</span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
            <div className="h-full rounded-full transition-all duration-500" style={{ width: `${(d.value / max) * 100}%`, background: color }} />
          </div>
        </div>
      ))}
    </div>
  )
}
