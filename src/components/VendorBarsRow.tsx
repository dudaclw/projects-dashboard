import { usePortfolioItems } from '../hooks/usePortfolioItems'
import type { PeriodFilter } from '../lib/kpis'
import { filterProjectsForPeriod } from '../lib/periodFilters'
import { computeVendorBarData } from '../lib/vendorCharts'
import { BarChart } from './BarChart'
import { ChartCard } from './ChartCard'
import { QueryState } from './QueryState'

interface VendorBarsRowProps {
  period: PeriodFilter
}

/** Porta a fileira "Abertos por Vendor" / "Concluídos por Vendor". */
export function VendorBarsRow({ period }: VendorBarsRowProps) {
  const { data: projects, isLoading, error } = usePortfolioItems()

  if (isLoading || error) return <QueryState isLoading={isLoading} error={error} />
  if (!projects) return null

  const { abertos, concluidos } = filterProjectsForPeriod(projects, period)
  const abertosData = computeVendorBarData(abertos)
  const concluidosData = computeVendorBarData(concluidos)

  return (
    <div className="charts-row" style={{ gridTemplateColumns: '1fr 1fr' }}>
      <ChartCard variant="chart" title="Abertos por Vendor" subtitle="No período selecionado" height={220}>
        <BarChart {...abertosData} datasetLabel="Abertos" />
      </ChartCard>
      <ChartCard variant="chart" title="Concluídos por Vendor" subtitle="No período selecionado" height={220}>
        <BarChart {...concluidosData} datasetLabel="Concluídos" />
      </ChartCard>
    </div>
  )
}
