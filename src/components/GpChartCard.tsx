import { usePortfolioItems } from '../hooks/usePortfolioItems'
import type { PeriodFilter } from '../lib/kpis'
import { computeGpStats } from '../lib/peopleCharts'
import { ChartCard } from './ChartCard'
import { PeopleBarChart } from './PeopleBarChart'
import { QueryState } from './QueryState'

interface GpChartCardProps {
  period: PeriodFilter
}

export function GpChartCard({ period }: GpChartCardProps) {
  const { data: projects, isLoading, error } = usePortfolioItems()

  return (
    <ChartCard
      title="Por gerente de projetos — Em andamento & Concluídos"
      subtitle="Concluídos = data de conclusão no período · Em andamento = status ativo hoje, independente do período · Exclui Cancelados"
      height={260}
    >
      <QueryState isLoading={isLoading} error={error} />
      {projects && <PeopleBarChart stats={computeGpStats(projects, period)} />}
    </ChartCard>
  )
}
