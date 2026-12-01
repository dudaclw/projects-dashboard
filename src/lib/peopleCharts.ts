import type { Project } from '../types/project'
import { lastDayOfMonth, parseDate } from './dateUtils'
import type { PeriodFilter } from './kpis'
import { STATUS_ATIVOS } from './periodFilters'

export interface PersonStat {
  name: string
  concluidos: number
  emAndamento: number
}

/**
 * Replica o agrupamento de "POR GERENTE DE PROJETOS" / "POR ANALISTA": um
 * projeto pode ter vários nomes separados por vírgula no campo (gp ou
 * owner), cada nome conta separadamente. Concluídos = data de conclusão
 * dentro do período. Em andamento = status ativo hoje, sem filtro de data
 * (mesmo critério do KPI). Só entra quem teve pelo menos uma contagem.
 */
export function computePersonStats(
  projects: Project[],
  period: PeriodFilter,
  field: 'gp' | 'owner',
  excludeName?: (name: string) => boolean,
): PersonStat[] {
  const data = projects.filter((p) => p.status !== 'Cancelado')
  const periodStart = new Date(period.startYear, period.startMonth - 1, 1)
  const periodEnd = lastDayOfMonth(period.endYear, period.endMonth)

  const map = new Map<string, { conc: number; and: number }>()

  data.forEach((p) => {
    const raw = p[field]
    if (!raw) return
    const conclusao = parseDate(p.conclusao)
    const isConcluidoNoPeriodo = !!conclusao && conclusao >= periodStart && conclusao <= periodEnd
    const isAtivo = STATUS_ATIVOS.includes(p.status)

    raw
      .split(',')
      .map((n) => n.trim())
      .forEach((name) => {
        const entry = map.get(name) ?? { conc: 0, and: 0 }
        if (isConcluidoNoPeriodo) entry.conc++
        if (isAtivo) entry.and++
        map.set(name, entry)
      })
  })

  return [...map.entries()]
    .filter(([name, v]) => v.conc + v.and > 0 && !excludeName?.(name))
    .sort((a, b) => b[1].conc + b[1].and - (a[1].conc + a[1].and))
    .map(([name, v]) => ({ name, concluidos: v.conc, emAndamento: v.and }))
}

export function computeGpStats(projects: Project[], period: PeriodFilter): PersonStat[] {
  return computePersonStats(projects, period, 'gp')
}

export function computeAnalistaStats(projects: Project[], period: PeriodFilter): PersonStat[] {
  return computePersonStats(projects, period, 'owner')
}

/** Nomes curtos pro eixo X: primeiro nome + inicial do sobrenome. */
export function shortenName(name: string): string {
  const parts = name.split(' ')
  return parts.length >= 2 ? `${parts[0]} ${parts[1][0]}.` : name
}
