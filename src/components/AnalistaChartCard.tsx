import { usePortfolioItems } from '../hooks/usePortfolioItems'
import type { PeriodFilter } from '../lib/kpis'
import { computeAnalistaStats } from '../lib/peopleCharts'
import { ChartCard } from './ChartCard'
import { PeopleBarChart } from './PeopleBarChart'
import { QueryState } from './QueryState'

interface AnalistaChartCardProps {
  period: PeriodFilter
}

export function AnalistaChartCard({ period }: AnalistaChartCardProps) {
  const { data: projects, isLoading, error } = usePortfolioItems()

  return (
    <ChartCard
      title="Por analista — Em andamento & Concluídos"
      subtitle="Concluídos = data de conclusão no período · Em andamento = status ativo hoje, independente do período · Exclui Cancelados"
      height={280}
    >
      <QueryState isLoading={isLoading} error={error} />
      {projects && <PeopleBarChart stats={computeAnalistaStats(projects, period)} />}
    </ChartCard>
  )
}
