import { formatDelta } from '../lib/formatDelta'

export type KpiColor = 'blue' | 'yellow' | 'green' | 'pink' | 'navy' | 'orange'

export interface KpiCardProps {
  label: string
  color: KpiColor
  value: number
  deltaPct: number | null
  curr: number
  prev: number
  currLabel: string
  prevLabel: string
}

export function KpiCard({ label, color, value, deltaPct, curr, prev, currLabel, prevLabel }: KpiCardProps) {
  const delta = formatDelta(deltaPct)

  return (
    <div className={`kpi-card ${color}`}>
      <div className="kpi-label">{label}</div>
      <div className="kpi-value">{value}</div>
      <div className={`kpi-delta ${delta.tone}`}>
        {delta.arrow && <span className="arrow">{delta.arrow}</span>}
        {delta.text}
      </div>
      <div className="kpi-sub">
        {prevLabel}: {prev} · {currLabel}: {curr}
      </div>
    </div>
  )
}
