import type { Project } from '../types/project'
import { lastDayOfMonth, MONTH_NAMES, parseDate } from './dateUtils'
import type { PeriodFilter } from './kpis'

/** Datas do monday.com vêm ora como ISO (YYYY-MM-DD), ora como texto tipo
 * "5 09:00/03/26" — normaliza pros dois formatos pro mesmo ISO. Idempotente:
 * uma data já em ISO passa direto. */
export function parseMondayDate(raw: string | null | undefined): string {
  if (!raw) return ''
  if (/^\d{4}-\d{2}-\d{2}/.test(raw)) return raw.slice(0, 10)
  const m = raw.match(/^(\d{1,2})\s[\d:]+\/(\d{2})\/(\d{2})/)
  if (m) return `20${m[3]}-${m[2]}-${m[1].padStart(2, '0')}`
  return raw
}

export interface DateDisplay {
  text: string
  missing: boolean
}

/** Formata qualquer data do monday (ISO ou texto cru) pra DD/MM/AA, ou um
 * marcador de "sem data" — substitui fmtDate()/fmtDateRaw() do original. */
export function formatDateDisplay(raw: string | null | undefined): DateDisplay {
  const iso = parseMondayDate(raw)
  const [y, mo, day] = iso.split('-')
  if (!y || !mo || !day) return { text: '—', missing: true }
  return { text: `${day}/${mo}/${y.slice(2)}`, missing: false }
}

export function initials(name: string): string {
  if (!name) return '?'
  const parts = name.trim().split(' ')
  return (parts[0][0] + (parts[1] ? parts[1][0] : '')).toUpperCase()
}

export function daysSince(iso: string | null | undefined): number {
  if (!iso) return 99999
  return Math.floor((Date.now() - new Date(iso).getTime()) / 86400000)
}

export function timeAgo(isoStr: string | null | undefined): string {
  if (!isoStr) return 'Sem registro'
  const diff = Math.floor((Date.now() - new Date(isoStr).getTime()) / 1000)
  if (diff < 60) return 'Agora mesmo'
  if (diff < 3600) return `${Math.floor(diff / 60)} min atrás`
  if (diff < 86400) return `${Math.floor(diff / 3600)}h atrás`
  const days = Math.floor(diff / 86400)
  if (days === 1) return '1 dia atrás'
  if (days < 30) return `${days} dias atrás`
  if (days < 60) return '1 mês atrás'
  if (days < 365) return `${Math.floor(days / 30)} meses atrás`
  return `${Math.floor(days / 365)} ano${Math.floor(days / 365) > 1 ? 's' : ''} atrás`
}

export function fmtDateFull(isoStr: string | null | undefined): string {
  if (!isoStr) return '—'
  return new Date(isoStr).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function diasEmAberto(abertura: string | null): string {
  if (!abertura) return '—'
  const ms = Date.now() - new Date(abertura).getTime()
  return `${Math.floor(ms / 86400000)} dias`
}

export function ragBarClass(rag: string): string {
  if (!rag) return 'pbar-na'
  if (rag.includes('prazo')) return 'pbar-ok'
  if (rag.includes('risco')) return 'pbar-risk'
  if (rag.includes('Atrasado')) return 'pbar-late'
  return 'pbar-na'
}

export interface RagInfo {
  cls: 'rag-ok' | 'rag-risk' | 'rag-late' | 'rag-na'
  text: string
}

export function ragInfo(rag: string): RagInfo {
  if (!rag) return { cls: 'rag-na', text: '—' }
  if (rag.includes('prazo')) return { cls: 'rag-ok', text: '✓ No prazo' }
  if (rag.includes('risco')) return { cls: 'rag-risk', text: '⚠ Em risco' }
  if (rag.includes('Atrasado')) return { cls: 'rag-late', text: '✕ Atrasado' }
  return { cls: 'rag-na', text: rag }
}

export type SortMode = 'antigo' | 'desatualizado' | 'implantador' | 'gp'

export function sortCards(items: Project[], mode: SortMode): Project[] {
  const arr = [...items]
  switch (mode) {
    case 'antigo':
      return arr.sort((a, b) => (a.abertura || '9999').localeCompare(b.abertura || '9999'))
    case 'desatualizado':
      return arr.sort(
        (a, b) => daysSince(b.lastUpdateDate || b.updatedAt) - daysSince(a.lastUpdateDate || a.updatedAt),
      )
    case 'implantador':
      return arr.sort((a, b) => {
        const na = (a.owner || 'zzz').split(',')[0].trim()
        const nb = (b.owner || 'zzz').split(',')[0].trim()
        return na.localeCompare(nb) || (a.abertura || '').localeCompare(b.abertura || '')
      })
    case 'gp':
      return arr.sort((a, b) => {
        const na = (a.gp || 'zzz').split(',')[0].trim()
        const nb = (b.gp || 'zzz').split(',')[0].trim()
        return na.localeCompare(nb) || (a.abertura || '').localeCompare(b.abertura || '')
      })
    default:
      return arr
  }
}

export interface ConcluidosMesResult {
  mesLabel: string
  items: Project[]
}

/**
 * Projetos com previsão de finalização (prevFim) caindo dentro do último mês
 * do período — porta renderConcluidosMes(). Nota: o mesLabel aqui usa ano com
 * 4 dígitos, diferente do de groupProjectsForList (2 dígitos) — isso já era
 * assim no original, mantido por fidelidade.
 */
export function computeConcluidosMes(projects: Project[], period: PeriodFilter): ConcluidosMesResult {
  const data = projects.filter((p) => p.status !== 'Cancelado')
  const periodEnd = lastDayOfMonth(period.endYear, period.endMonth)
  const periodStart = new Date(period.endYear, period.endMonth - 1, 1)
  const mesLabel = `${MONTH_NAMES[period.endMonth - 1]}/${period.endYear}`

  const items = data
    .filter((p) => {
      const iso = parseMondayDate(p.prevFim)
      if (!iso) return false
      const d = parseDate(iso)
      return !!d && d >= periodStart && d <= periodEnd
    })
    .sort((a, b) => (parseMondayDate(a.prevFim) || '').localeCompare(parseMondayDate(b.prevFim) || ''))

  return { mesLabel, items }
}

export interface ProjectGroup {
  key: string
  label: string
  cls: string
  dot: string
  items: Project[]
}

/**
 * Replica os grupos de renderProjectList(): Concluídos no último mês do
 * período, Em andamento, Em pausa, Bloqueado — cada um já ordenado pelo modo
 * escolhido, e só os grupos que têm pelo menos um projeto.
 */
export function groupProjectsForList(projects: Project[], period: PeriodFilter, sortMode: SortMode): ProjectGroup[] {
  const data = projects.filter((p) => p.status !== 'Cancelado')
  const periodEnd = lastDayOfMonth(period.endYear, period.endMonth)
  const periodStart = new Date(period.endYear, period.endMonth - 1, 1)
  const mesLabel = `${MONTH_NAMES[period.endMonth - 1]}/${String(period.endYear).slice(2)}`

  const concluidosDoMes = data.filter((p) => {
    const c = parseDate(p.conclusao)
    return !!c && c >= periodStart && c <= periodEnd
  })

  const defs: { key: string; label: string; cls: string; dot: string; items?: Project[] }[] = [
    { key: '__concluidos__', label: `Concluídos em ${mesLabel}`, cls: 'concluido', dot: 'dot-concluido', items: concluidosDoMes },
    { key: 'Em andamento', label: 'Em andamento', cls: 'andamento', dot: 'dot-andamento' },
    { key: 'Em Pausa', label: 'Em pausa', cls: 'pausado', dot: 'dot-pausado' },
    { key: 'Bloqueado', label: 'Bloqueado', cls: 'bloqueado', dot: 'dot-bloqueado' },
  ]

  return defs
    .map((g) => ({ ...g, items: sortCards(g.items ?? data.filter((p) => p.status === g.key), sortMode) }))
    .filter((g) => g.items.length > 0)
}
