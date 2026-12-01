import type { ReactNode } from 'react'

interface ChartCardProps {
  title: string
  subtitle: string
  height: number
  children: ReactNode
  /** 'trend' = card largo (.trend-card, usado pela Evolução mensal).
   * 'chart' = card de grade (.chart-card, usado nas linhas de gráficos menores). */
  variant?: 'trend' | 'chart'
}

export function ChartCard({ title, subtitle, height, children, variant = 'trend' }: ChartCardProps) {
  return (
    <div className={variant === 'chart' ? 'chart-card' : 'trend-card'}>
      <h3>{title}</h3>
      <div className="chart-sub">{subtitle}</div>
      <div className="chart-wrapper" style={{ height }}>
        {children}
      </div>
    </div>
  )
}
