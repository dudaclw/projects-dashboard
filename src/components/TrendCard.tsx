import { usePortfolioItems } from '../hooks/usePortfolioItems'
import { computeAndamentoTrend } from '../lib/trend'
import type { PeriodFilter } from '../lib/kpis'
import { ChartCard } from './ChartCard'
import { QueryState } from './QueryState'
import { TrendChart } from './TrendChart'

interface TrendCardProps {
  period: PeriodFilter
}

export function TrendCard({ period }: TrendCardProps) {
  const { data: projects, isLoading, error } = usePortfolioItems()

  return (
    <ChartCard
      title="Evolução mensal — Em andamento"
      subtitle="Projetos ativos em cada mês do período selecionado (aberto ≤ fim do mês e conclusão > fim do mês ou nula)"
      height={200}
    >
      <QueryState isLoading={isLoading} error={error} />
      {projects && <TrendChart points={computeAndamentoTrend(projects, period)} />}
    </ChartCard>
  )
}
