import { usePortfolioItems } from '../hooks/usePortfolioItems'
import { computeKpis, type KpiSummary, type PeriodFilter } from '../lib/kpis'
import { KpiCard, type KpiColor } from './KpiCard'
import { QueryState } from './QueryState'

interface KpiGridProps {
  period: PeriodFilter
}

type KpiKey = 'abertos' | 'emAndamento' | 'concluidos' | 'migracao' | 'integracao' | 'semCobranca'

const KPI_CONFIG: { key: KpiKey; label: string; color: KpiColor }[] = [
  { key: 'abertos', label: 'Abertos', color: 'blue' },
  { key: 'emAndamento', label: 'Em andamento', color: 'yellow' },
  { key: 'concluidos', label: 'Concluídos', color: 'green' },
  { key: 'migracao', label: 'Migração', color: 'pink' },
  { key: 'integracao', label: 'Integração', color: 'navy' },
  { key: 'semCobranca', label: 'Sem cobrança', color: 'orange' },
]

export function KpiGrid({ period }: KpiGridProps) {
  const { data: projects, isLoading, error } = usePortfolioItems()

  if (isLoading || error) {
    return <QueryState isLoading={isLoading} error={error} loadingLabel="Carregando indicadores…" errorLabel="Erro ao carregar indicadores" />
  }
  if (!projects) return null

  const kpis: KpiSummary = computeKpis(projects, period)

  return (
    <div className="kpi-grid">
      {KPI_CONFIG.map(({ key, label, color }) => {
        const kpi = kpis[key]
        return (
          <KpiCard
            key={key}
            label={label}
            color={color}
            value={kpi.total}
            deltaPct={kpi.deltaPct}
            curr={kpi.curr}
            prev={kpi.prev}
            currLabel={kpis.currLabel}
            prevLabel={kpis.prevLabel}
          />
        )
      })}
    </div>
  )
}
