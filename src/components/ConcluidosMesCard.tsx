import { usePortfolioItems } from '../hooks/usePortfolioItems'
import type { PeriodFilter } from '../lib/kpis'
import { computeConcluidosMes } from '../lib/projectCard'
import { ProjectCard } from './ProjectCard'
import { QueryState } from './QueryState'

interface ConcluidosMesCardProps {
  period: PeriodFilter
}

/** Porta renderConcluidosMes() — cards dos projetos com previsão de
 * finalização no último mês do período selecionado. */
export function ConcluidosMesCard({ period }: ConcluidosMesCardProps) {
  const { data: projects, isLoading, error } = usePortfolioItems()
  const result = projects ? computeConcluidosMes(projects, period) : null

  const title = result
    ? `Previsão de entrega em ${result.mesLabel} — ${result.items.length} projeto${result.items.length !== 1 ? 's' : ''}`
    : 'Previsão de entrega no mês'

  return (
    <div className="trend-card">
      <h3>{title}</h3>
      <div className="chart-sub">Projetos com data de finalização prevista no último mês do período selecionado</div>
      <div style={{ marginTop: 16 }}>
        <QueryState isLoading={isLoading} error={error} />
        {result && result.items.length === 0 && (
          <p style={{ color: 'var(--muted)', fontSize: 13 }}>Nenhum projeto com previsão de entrega neste mês.</p>
        )}
        {result && result.items.length > 0 && (
          <div className="pcard-grid">
            {result.items.map((p) => (
              <ProjectCard key={p.id} project={p} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
