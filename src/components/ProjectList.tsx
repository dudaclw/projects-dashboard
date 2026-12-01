import { useState } from 'react'
import { usePortfolioItems } from '../hooks/usePortfolioItems'
import { groupProjectsForList, type SortMode } from '../lib/projectCard'
import type { PeriodFilter } from '../lib/kpis'
import { ProjectCard } from './ProjectCard'
import { QueryState } from './QueryState'

interface ProjectListProps {
  period: PeriodFilter
}

/** Porta renderProjectList() — o conteúdo só é calculado quando expandido
 * (o useState de `expanded` controlando o render condicional já dá a mesma
 * economia que o display:none + render-só-ao-abrir do original). */
export function ProjectList({ period }: ProjectListProps) {
  const [expanded, setExpanded] = useState(false)
  const [sortMode, setSortMode] = useState<SortMode>('antigo')
  const { data: projects, isLoading, error } = usePortfolioItems()

  const groups = projects ? groupProjectsForList(projects, period, sortMode) : []

  return (
    <div className="project-list-section">
      <button className={`btn-expand${expanded ? ' open' : ''}`} onClick={() => setExpanded((v) => !v)}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="6 9 12 15 18 9" />
        </svg>
        {expanded ? 'Recolher detalhes dos projetos' : 'Expandir detalhes dos projetos'}
      </button>

      {expanded && (
        <div className="project-list-wrap">
          <div className="plist-toolbar">
            <label htmlFor="card-sort">Ordenar por</label>
            <select id="card-sort" value={sortMode} onChange={(e) => setSortMode(e.target.value as SortMode)}>
              <option value="antigo">Mais antigo</option>
              <option value="desatualizado">Desatualizado</option>
              <option value="implantador">Implantador</option>
              <option value="gp">GP</option>
            </select>
          </div>

          <QueryState isLoading={isLoading} error={error} />

          {projects && groups.length === 0 && (
            <p style={{ color: 'var(--muted)', fontSize: 13, padding: 16 }}>Nenhum projeto ativo no período selecionado.</p>
          )}

          {groups.map((g) => (
            <div className="status-group" key={g.key}>
              <div className={`status-group-title ${g.cls}`}>
                <span className={`status-dot ${g.dot}`} />
                {g.label} — {g.items.length} projeto{g.items.length > 1 ? 's' : ''}
              </div>
              <div className="pcard-grid">
                {g.items.map((p) => (
                  <ProjectCard key={p.id} project={p} />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
