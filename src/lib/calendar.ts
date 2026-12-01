import type { Project } from '../types/project'
import { parseDate } from './dateUtils'
import { parseMondayDate } from './projectCard'

/** Remove acentos e pontuação — usado pra comparar nomes de tarefa/status de
 * forma tolerante ("Go Live", "GO-LIVE" e "golive" viram o mesmo texto). */
export function normNome(s: string): string {
  return (s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
}

/** Porta ehGoLive() — identifica a tarefa de Go Live entre os itens vinculados
 * ao projeto, excluindo tarefas parecidas mas que não são o Go Live em si. */
export function ehGoLive(nome: string): boolean {
  const n = normNome(nome)
  if (!n.includes('golive')) return false
  if (n.includes('posgolive') || n.includes('acompanhamento') || n.includes('hypercare')) return false
  if (n.includes('gonogo') || n.includes('runbook') || n.includes('checklist')) return false
  return true
}

export type GoLiveEventType = 'golive' | 'prev'

export interface GoLiveEvent {
  tipo: GoLiveEventType
  data: string
  projeto: string
  tarefa: string
  portfolioId: string
  owner: string
  vendor: string
  status: string
}

/** Porta eventosPrevFim() — um evento tipo "prev" por projeto ativo com
 * previsão de finalização preenchida. */
export function eventosPrevFim(ativos: Project[]): GoLiveEvent[] {
  return ativos
    .map((p): GoLiveEvent | null => {
      const iso = parseMondayDate(p.prevFim)
      if (!iso) return null
      return {
        tipo: 'prev',
        data: iso.slice(0, 10),
        projeto: p.name,
        tarefa: 'Finalização prevista',
        portfolioId: p.id,
        owner: p.owner,
        vendor: p.vendor,
        status: p.status,
      }
    })
    .filter((e): e is GoLiveEvent => e !== null)
}

/** Porta calClasse() — cor do evento no calendário conforme tipo/status/data. */
export function calClasse(ev: GoLiveEvent, dia: Date, hoje: Date): string {
  if (ev.tipo === 'prev') return dia < hoje ? 'cal-prev-late' : 'cal-prev'
  const st = normNome(ev.status)
  if (st.includes('concluido') || st.includes('done') || st.includes('feito')) return 'cal-ok'
  return dia < hoje ? 'cal-late' : 'cal-plan'
}

/** Agrupa eventos por dia do mês (só os do ano/mês pedidos), cada dia
 * ordenado com Go Lives antes de previsões — porta o trecho de renderCal(). */
export function groupEventsByDay(events: GoLiveEvent[], year: number, month: number): Map<number, GoLiveEvent[]> {
  const porDia = new Map<number, GoLiveEvent[]>()
  events.forEach((ev) => {
    const d = parseDate(ev.data)
    if (d && d.getFullYear() === year && d.getMonth() === month) {
      const list = porDia.get(d.getDate()) ?? []
      list.push(ev)
      porDia.set(d.getDate(), list)
    }
  })
  porDia.forEach((list) => list.sort((a, b) => (a.tipo === b.tipo ? 0 : a.tipo === 'golive' ? -1 : 1)))
  return porDia
}

export function daysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate()
}

export function firstWeekday(year: number, month: number): number {
  return new Date(year, month, 1).getDay()
}
