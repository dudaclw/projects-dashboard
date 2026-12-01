import { describe, expect, it } from 'vitest'
import type { PeriodFilter } from './kpis'
import { filterProjectsForPeriod } from './periodFilters'
import { makeProject } from './testFactories'

const period: PeriodFilter = { startMonth: 1, startYear: 2026, endMonth: 3, endYear: 2026 }

describe('filterProjectsForPeriod', () => {
  it('separa abertos, concluídos e em andamento, excluindo cancelados de tudo', () => {
    const projects = [
      makeProject({ id: 'p1', abertura: '2026-02-01', status: 'Em andamento' }),
      makeProject({ id: 'p2', conclusao: '2026-02-15', status: 'Concluído' }),
      makeProject({ id: 'p3', status: 'Bloqueado' }),
      makeProject({ id: 'p4', abertura: '2026-02-01', status: 'Cancelado' }),
    ]
    const { abertos, concluidos, emAndamento } = filterProjectsForPeriod(projects, period)

    expect(abertos.map((p) => p.id)).toEqual(['p1'])
    expect(concluidos.map((p) => p.id)).toEqual(['p2'])
    expect(emAndamento.map((p) => p.id)).toEqual(['p1', 'p3'])
  })

  it('em andamento não depende da data de abertura estar no período', () => {
    const projects = [makeProject({ id: 'antigo', abertura: '2020-01-01', status: 'Em Pausa' })]
    expect(filterProjectsForPeriod(projects, period).emAndamento.map((p) => p.id)).toEqual(['antigo'])
  })
})
