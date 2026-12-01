import { usePortfolioItems } from '../hooks/usePortfolioItems'
import type { PeriodFilter } from '../lib/kpis'
import { computeNovosConcluidosPorMes } from '../lib/trend'
import { ChartCard } from './ChartCard'
import { DualLineChart } from './DualLineChart'
import { QueryState } from './QueryState'

interface DualLineCardProps {
  period: PeriodFilter
}

export function DualLineCard({ period }: DualLineCardProps) {
  const { data: projects, isLoading, error } = usePortfolioItems()

  return (
    <ChartCard
      title="Projetos novos & concluídos — por mês"
      subtitle="Novos = data de abertura no mês · Concluídos = data de conclusão no mês"
      height={220}
    >
      <QueryState isLoading={isLoading} error={error} />
      {projects && <DualLineChart {...computeNovosConcluidosPorMes(projects, period)} />}
    </ChartCard>
  )
}
