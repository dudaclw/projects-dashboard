import { usePortfolioItems } from '../hooks/usePortfolioItems'
import type { PeriodFilter } from '../lib/kpis'
import { filterProjectsForPeriod } from '../lib/periodFilters'
import { computeLeadTimeData, computeValorHoraData } from '../lib/vendorCharts'
import { ChartCard } from './ChartCard'
import { LeadTimeChart } from './LeadTimeChart'
import { QueryState } from './QueryState'
import { ValorHoraChart } from './ValorHoraChart'

interface ValorHoraLeadTimeRowProps {
  period: PeriodFilter
}

export function ValorHoraLeadTimeRow({ period }: ValorHoraLeadTimeRowProps) {
  const { data: projects, isLoading, error } = usePortfolioItems()

  if (isLoading || error) return <QueryState isLoading={isLoading} error={error} />
  if (!projects) return null

  const { concluidos } = filterProjectsForPeriod(projects, period)
  const vh = computeValorHoraData(concluidos)
  const lt = computeLeadTimeData(concluidos)

  return (
    <div className="charts-row-2">
      <ChartCard
        variant="chart"
        title="Valor da Hora médio — Concluídos"
        subtitle="Média por vendor · Projetos com valor > 0 · Período selecionado"
        height={260}
      >
        <ValorHoraChart {...vh} />
      </ChartCard>
      <ChartCard
        variant="chart"
        title="Projetos Concluídos — Lead Time médio (dias)"
        subtitle="Média de dias entre abertura e conclusão · Período selecionado"
        height={260}
      >
        <LeadTimeChart {...lt} />
      </ChartCard>
    </div>
  )
}
