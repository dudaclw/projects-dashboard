import type { Project } from '../types/project'
import { parseDate } from './dateUtils'
import { parseMondayDate } from './projectCard'

export const GANTT_STATUSES = ['Em andamento', 'Em Pausa', 'Bloqueado', 'Não iniciado']

/** Porta ganttItems() — projetos ativos, independente do filtro de período
 * (o Gantt sempre mostra o cronograma atual, não um recorte histórico). */
export function ganttItems(projects: Project[]): Project[] {
  return projects.filter((p) => GANTT_STATUSES.includes(p.status))
}

export function firstOwner(p: Project): string {
  return p.owner ? p.owner.split(',')[0].trim() : 'Sem responsável'
}

export function firstGp(p: Project): string {
  return p.gp ? p.gp.split(',')[0].trim() : 'Sem analista'
}

export type RagTone = 'd' | 'w' | 's' | 'n'

export function ragBarTone(rag: string): RagTone {
  if (!rag) return 'n'
  if (rag.includes('Atrasado')) return 'd'
  if (rag.includes('risco')) return 'w'
  if (rag.includes('prazo')) return 's'
  return 'n'
}

export interface GanttRow {
  project: Project
  ini: Date
  fim: Date | null
  est: boolean // início estimado (sem data de kickoff)
  nod: boolean // sem data de entrega prevista
}

/** Porta o cálculo de início/fim de cada barra dentro de renderGantt():
 * início = kickoff (ou abertura, se não tiver kickoff); fim = previsão de
 * finalização. Descarta itens sem nenhuma data de início utilizável. */
export function computeGanttRows(items: Project[]): GanttRow[] {
  return items
    .map((p) => {
      const koIso = parseMondayDate(p.kickoff)
      const est = !koIso
      const ini = parseDate(koIso || p.abertura)
      const fIso = parseMondayDate(p.prevFim)
      const fim = fIso ? parseDate(fIso) : null
      return { project: p, ini, fim, est, nod: !fim }
    })
    .filter((r): r is GanttRow => r.ini !== null)
}

export interface GanttGroup {
  owner: string
  rows: GanttRow[]
}

/** Agrupa por implantador (primeiro nome do owner), cada grupo ordenado por
 * data de início, grupos ordenados por volume decrescente. */
export function groupGanttRows(rows: GanttRow[]): GanttGroup[] {
  const groups = new Map<string, GanttRow[]>()
  rows.forEach((r) => {
    const owner = firstOwner(r.project)
    const list = groups.get(owner) ?? []
    list.push(r)
    groups.set(owner, list)
  })
  return [...groups.entries()]
    .map(([owner, list]) => ({ owner, rows: [...list].sort((a, b) => a.ini.getTime() - b.ini.getTime()) }))
    .sort((a, b) => b.rows.length - a.rows.length)
}

export interface TimelineScale {
  min: Date
  max: Date
  spanDays: number
}

/** Porta a janela temporal com folga de renderGantt(): do início do mês mais
 * cedo até 2 meses depois do mês mais tarde, sempre incluindo hoje. */
export function computeTimelineScale(rows: GanttRow[], today: Date): TimelineScale {
  const startTimes = rows.map((r) => r.ini.getTime())
  const endTimes = rows.map((r) => (r.fim ?? today).getTime())
  let min = new Date(Math.min(...startTimes, today.getTime()))
  let max = new Date(Math.max(...endTimes, today.getTime()))
  min = new Date(min.getFullYear(), min.getMonth(), 1)
  max = new Date(max.getFullYear(), max.getMonth() + 2, 0)
  const spanDays = (max.getTime() - min.getTime()) / 86400000
  return { min, max, spanDays }
}

export function dateToPercent(scale: TimelineScale, d: Date): number {
  return ((d.getTime() - scale.min.getTime()) / 86400000 / scale.spanDays) * 100
}

export interface MonthTick {
  key: string
  percent: number
  label: string
  isYearStart: boolean
}

const MESES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez']

/** Uma marcação por mês visível na janela — usada tanto pro rótulo do
 * cabeçalho quanto pras linhas de grade repetidas em cada linha do Gantt. */
export function computeMonthTicks(scale: TimelineScale): MonthTick[] {
  const ticks: MonthTick[] = []
  let t = new Date(scale.min.getFullYear(), scale.min.getMonth(), 1)
  while (t <= scale.max) {
    const x = dateToPercent(scale, t)
    if (x >= 0 && x <= 100) {
      ticks.push({
        key: `${t.getFullYear()}-${t.getMonth()}`,
        percent: x,
        label: `${MESES[t.getMonth()]}/${String(t.getFullYear()).slice(2)}`,
        isYearStart: t.getMonth() === 0,
      })
    }
    t = new Date(t.getFullYear(), t.getMonth() + 1, 1)
  }
  return ticks
}

const MES_PX = 58

/** Largura mínima (px) do trilho scrollável — um mês nunca fica mais estreito
 * que MES_PX, garantindo legibilidade mesmo com período longo. */
export function computeTrackWidth(scale: TimelineScale): number {
  const totalMeses = (scale.max.getFullYear() - scale.min.getFullYear()) * 12 + (scale.max.getMonth() - scale.min.getMonth()) + 1
  return totalMeses * MES_PX
}

export interface GanttBarGeometry {
  left: number
  width: number
  narrow: boolean
  tone: RagTone
  overdue: boolean
  dateLabel: string
}

export function computeBarGeometry(row: GanttRow, scale: TimelineScale, today: Date): GanttBarGeometry {
  const left = dateToPercent(scale, row.ini)
  const rightEdge = row.nod ? dateToPercent(scale, today) : dateToPercent(scale, row.fim as Date)
  const width = Math.max(rightEdge - left, 0.6)
  const overdue = !!row.fim && row.fim < today
  const dateLabel = row.nod || !row.fim ? '—' : `${String(row.fim.getDate()).padStart(2, '0')}/${String(row.fim.getMonth() + 1).padStart(2, '0')}`
  return { left, width, narrow: width < 14, tone: ragBarTone(row.project.rag), overdue, dateLabel }
}

export function ganttTooltip(row: GanttRow, geo: GanttBarGeometry): string {
  const { project: p, nod, est } = row
  return `${p.name} · ${p.status}${nod ? ' · sem data de entrega' : ' · entrega ' + geo.dateLabel}${est ? ' · início estimado' : ''}${p.adiamentos ? ' · ' + p.adiamentos + ' adiamento(s)' : ''}`
}

export interface ChipOption {
  label: string
  count: number
  short: string
}

function chipsFromCounts(itemsTotal: number, counts: [string, number][], truncate: boolean): ChipOption[] {
  return [
    { label: 'Todos', count: itemsTotal, short: 'Todos' },
    ...counts.map(([label, count]) => ({ label, count, short: truncate ? label.split(' ')[0] : label })),
  ]
}

export function computeStatusChips(items: Project[]): ChipOption[] {
  const counts = GANTT_STATUSES.map((st) => [st, items.filter((p) => p.status === st).length] as [string, number]).filter(
    ([, n]) => n > 0,
  )
  return chipsFromCounts(items.length, counts, false)
}

export function computeOwnerChips(items: Project[]): ChipOption[] {
  const byOwner = new Map<string, number>()
  items.forEach((p) => {
    const o = firstOwner(p)
    byOwner.set(o, (byOwner.get(o) ?? 0) + 1)
  })
  const sorted = [...byOwner.entries()].sort((a, b) => b[1] - a[1])
  return chipsFromCounts(items.length, sorted, true)
}

export function computeGpChips(items: Project[]): ChipOption[] {
  const byGp = new Map<string, number>()
  items.forEach((p) => {
    const g = firstGp(p)
    byGp.set(g, (byGp.get(g) ?? 0) + 1)
  })
  const sorted = [...byGp.entries()].sort((a, b) => b[1] - a[1])
  return chipsFromCounts(items.length, sorted, true)
}
