import type { Project } from '../types/project'
import { generateMonths, lastDayOfMonth, monthKey, monthLabel, parseDate } from './dateUtils'
import type { PeriodFilter } from './kpis'

export interface TrendPoint {
  key: string
  label: string
  value: number
}

/**
 * Replica o cálculo de "Evolução mensal — Em andamento" de recalculate() em
 * Serviços_V4.html: reconstrói, mês a mês, quantos projetos estavam ativos
 * (abertos até o fim do mês e ainda sem conclusão, ou concluídos depois dele).
 */
export function computeAndamentoTrend(projects: Project[], period: PeriodFilter): TrendPoint[] {
  const data = projects.filter((p) => p.status !== 'Cancelado')
  const startKey = monthKey(period.startYear, period.startMonth)
  const endKey = monthKey(period.endYear, period.endMonth)

  return generateMonths(startKey, endKey).map((key) => {
    const [y, m] = key.split('-').map(Number)
    const monthEnd = lastDayOfMonth(y, m)
    const value = data.filter((p) => {
      const abertura = parseDate(p.abertura)
      const conclusao = parseDate(p.conclusao)
      return !!abertura && abertura <= monthEnd && (!conclusao || conclusao > monthEnd)
    }).length
    return { key, label: monthLabel(key), value }
  })
}

export interface NovosConcluidosData {
  labels: string[]
  novos: number[]
  concluidos: number[]
}

/**
 * Replica "Monthly Compare" + renderDualLine(): quantos projetos abriram e
 * quantos concluíram em cada mês do período — dois contadores independentes,
 * não relacionados ao "ainda ativo" do computeAndamentoTrend.
 */
export function computeNovosConcluidosPorMes(projects: Project[], period: PeriodFilter): NovosConcluidosData {
  const data = projects.filter((p) => p.status !== 'Cancelado')
  const startKey = monthKey(period.startYear, period.startMonth)
  const endKey = monthKey(period.endYear, period.endMonth)
  const months = generateMonths(startKey, endKey)

  const countInMonth = (dateField: 'abertura' | 'conclusao') =>
    months.map((key) => {
      const [y, m] = key.split('-').map(Number)
      const monthStart = new Date(y, m - 1, 1)
      const monthEnd = lastDayOfMonth(y, m)
      return data.filter((p) => {
        const d = parseDate(p[dateField])
        return !!d && d >= monthStart && d <= monthEnd
      }).length
    })

  return {
    labels: months.map(monthLabel),
    novos: countInMonth('abertura'),
    concluidos: countInMonth('conclusao'),
  }
}
