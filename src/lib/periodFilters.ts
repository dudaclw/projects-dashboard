import type { Project } from '../types/project'
import { lastDayOfMonth, parseDate } from './dateUtils'
import type { PeriodFilter } from './kpis'

export const STATUS_ATIVOS = ['Em andamento', 'Bloqueado', 'Em Pausa']

export interface PeriodProjects {
  abertos: Project[]
  concluidos: Project[]
  emAndamento: Project[]
}

/**
 * Os três recortes de projetos usados por praticamente todo gráfico do
 * dashboard: abertos e concluídos dentro do período selecionado, e em
 * andamento (status ativo hoje, independente da data de abertura). Extraído
 * de dentro de recalculate() pra ser reaproveitado pelos gráficos por vendor,
 * produto, estágio, RAG etc. sem duplicar o filtro em cada um.
 */
export function filterProjectsForPeriod(projects: Project[], period: PeriodFilter): PeriodProjects {
  const data = projects.filter((p) => p.status !== 'Cancelado')
  const periodStart = new Date(period.startYear, period.startMonth - 1, 1)
  const periodEnd = lastDayOfMonth(period.endYear, period.endMonth)

  const abertos = data.filter((p) => {
    const d = parseDate(p.abertura)
    return !!d && d >= periodStart && d <= periodEnd
  })
  const concluidos = data.filter((p) => {
    const d = parseDate(p.conclusao)
    return !!d && d >= periodStart && d <= periodEnd
  })
  const emAndamento = data.filter((p) => STATUS_ATIVOS.includes(p.status))

  return { abertos, concluidos, emAndamento }
}
