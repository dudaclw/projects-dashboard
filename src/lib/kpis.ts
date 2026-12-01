import type { Project } from '../types/project'
import { lastDayOfMonth, monthKey, parseDate, percentDelta, prevMonthKey } from './dateUtils'
import { filterProjectsForPeriod, STATUS_ATIVOS } from './periodFilters'

const MONTH_NAMES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez']

export interface PeriodFilter {
  startMonth: number // 1-12
  startYear: number
  endMonth: number // 1-12
  endYear: number
}

export interface KpiValue {
  total: number
  curr: number
  prev: number
  deltaPct: number | null
}

export interface KpiSummary {
  abertos: KpiValue
  emAndamento: KpiValue
  concluidos: KpiValue
  migracao: KpiValue
  integracao: KpiValue
  semCobranca: KpiValue
  currLabel: string
  prevLabel: string
}

function inRange(d: Date | null, start: Date, end: Date): boolean {
  return !!d && d >= start && d <= end
}

function buildKpi(total: Project[], curr: Project[], prev: Project[]): KpiValue {
  return {
    total: total.length,
    curr: curr.length,
    prev: prev.length,
    deltaPct: percentDelta(curr.length, prev.length),
  }
}

/**
 * Replica a lógica de KPIs de recalculate() em Serviços_V4.html: totais do
 * período completo, e delta sempre do último mês do período vs. o mês
 * imediatamente anterior — mesmo que esse mês anterior esteja fora do período
 * selecionado.
 */
export function computeKpis(projects: Project[], period: PeriodFilter): KpiSummary {
  const data = projects.filter((p) => p.status !== 'Cancelado')
  const { abertos, concluidos, emAndamento } = filterProjectsForPeriod(projects, period)

  const endKey = monthKey(period.endYear, period.endMonth)
  const prevKey = prevMonthKey(endKey)
  const [lmy, lmm] = endKey.split('-').map(Number)
  const [pmy, pmm] = prevKey.split('-').map(Number)

  const lastMonthStart = new Date(lmy, lmm - 1, 1)
  const lastMonthEnd = lastDayOfMonth(lmy, lmm)
  const prevMonthStart = new Date(pmy, pmm - 1, 1)
  const prevMonthEnd = lastDayOfMonth(pmy, pmm)

  const currLabel = `${MONTH_NAMES[lmm - 1]}/${String(lmy).slice(2)}`
  const prevLabel = `${MONTH_NAMES[pmm - 1]}/${String(pmy).slice(2)}`

  // Totais do período completo (abertos/concluidos/emAndamento vêm de filterProjectsForPeriod)
  const periodStart = new Date(period.startYear, period.startMonth - 1, 1)
  const periodEnd = lastDayOfMonth(period.endYear, period.endMonth)
  const migracao = abertos.filter((p) => p.migracao === 'Sim')
  const integracao = abertos.filter((p) => p.integracao === 'Sim')
  const semCobranca = data.filter(
    (p) => inRange(parseDate(p.abertura), periodStart, periodEnd) && p.semcob === true,
  )

  // Último mês do período vs. mês imediatamente anterior
  const abertosCurr = data.filter((p) => inRange(parseDate(p.abertura), lastMonthStart, lastMonthEnd))
  const abertosPrev = data.filter((p) => inRange(parseDate(p.abertura), prevMonthStart, prevMonthEnd))

  const concluidosCurr = data.filter((p) => inRange(parseDate(p.conclusao), lastMonthStart, lastMonthEnd))
  const concluidosPrev = data.filter((p) => inRange(parseDate(p.conclusao), prevMonthStart, prevMonthEnd))

  const emAndamentoCurr = emAndamento
  const emAndamentoPrev = data.filter((p) => {
    const c = parseDate(p.conclusao)
    return (!c || c > prevMonthEnd) && STATUS_ATIVOS.includes(p.status)
  })

  const migracaoCurr = abertosCurr.filter((p) => p.migracao === 'Sim')
  const migracaoPrev = abertosPrev.filter((p) => p.migracao === 'Sim')

  const integracaoCurr = abertosCurr.filter((p) => p.integracao === 'Sim')
  const integracaoPrev = abertosPrev.filter((p) => p.integracao === 'Sim')

  const semCobCurr = data.filter(
    (p) => inRange(parseDate(p.abertura), lastMonthStart, lastMonthEnd) && p.semcob === true,
  )
  const semCobPrev = data.filter(
    (p) => inRange(parseDate(p.abertura), prevMonthStart, prevMonthEnd) && p.semcob === true,
  )

  return {
    abertos: buildKpi(abertos, abertosCurr, abertosPrev),
    emAndamento: buildKpi(emAndamento, emAndamentoCurr, emAndamentoPrev),
    concluidos: buildKpi(concluidos, concluidosCurr, concluidosPrev),
    migracao: buildKpi(migracao, migracaoCurr, migracaoPrev),
    integracao: buildKpi(integracao, integracaoCurr, integracaoPrev),
    semCobranca: buildKpi(semCobranca, semCobCurr, semCobPrev),
    currLabel,
    prevLabel,
  }
}
