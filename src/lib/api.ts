import type { MondayItem, PortfolioItemsResponse } from '../types/monday'
import type { Project } from '../types/project'
import { DATA_SOURCE, PROXY_URL } from '../config'
import { ehGoLive, type GoLiveEvent } from './calendar'
import { gerarGoLivesDemo, gerarProjetosDemo } from './demoData'

// Ids das colunas do board de portfólio — mesmos do server.js do proxy.
const COL_ABERTURA = 'date_mkw4manf'
const COL_CONCLUSAO = 'date_mktytt4s'
const COL_STATUS = 'color_mm0gbvra'
const COL_VENDOR = 'color_mkts64f1'
const COL_MIGRACAO = 'color_mm0fwkv1'
const COL_INTEGRACAO = 'color_mm0fb099'
const COL_RAG = 'portfolio_project_rag'
const COL_TIPO = 'color_mm3shrr1'
const COL_VALOR = 'numeric_mm267px0'
const COL_VH = 'formula_mm29jwwc'
const COL_LT = 'formula_mkzn45cc'
const COL_OWNER = 'portfolio_project_owner'
const COL_GP = 'multiple_person_mkzem90n'
const COL_ESTAGIO = 'color_mm0g25yq'
const COL_KICKOFF = 'date_mm0fn7xh'
const COL_ADIAM = 'numeric_mm4bes2z'
const COL_EXPECTATIVA = 'date_mm0fdj31'
const COL_PREV_FIM = 'date_mm0fdte6'

async function proxyGet<T>(path: string): Promise<T> {
  const res = await fetch(`${PROXY_URL}${path}`)
  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    throw new Error(body.error || `HTTP ${res.status}: ${res.statusText}`)
  }
  return res.json() as Promise<T>
}

async function proxyPost<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${PROXY_URL}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.error || `HTTP ${res.status}: ${res.statusText}`)
  }
  return res.json() as Promise<T>
}

async function fetchAllItems(): Promise<MondayItem[]> {
  const allItems: MondayItem[] = []
  let cursor: string | null = null

  for (;;) {
    const qs: string = cursor ? `?cursor=${encodeURIComponent(cursor)}` : ''
    const page: PortfolioItemsResponse = await proxyGet<PortfolioItemsResponse>(`/api/portfolio/items${qs}`)
    allItems.push(...page.items)
    cursor = page.cursor
    if (!cursor) break
  }

  return allItems
}

function mapItem(item: MondayItem): Project {
  const cv: Record<string, string | null> = {}
  item.column_values.forEach((c) => {
    cv[c.id] = (c.display_value !== undefined ? c.display_value : c.text) ?? null
  })

  const valorRaw = cv[COL_VALOR]
  const vhRaw = cv[COL_VH]
  const ltRaw = cv[COL_LT]
  const valor = parseFloat(valorRaw ?? '') || 0

  const upd = item.updates?.[0] ?? null

  return {
    id: item.id,
    name: item.name,
    updatedAt: item.updated_at || '',
    lastUpdateText: upd ? (upd.text_body || '').trim() : '',
    lastUpdateDate: upd ? upd.created_at : '',
    lastUpdateBy: upd?.creator?.name ?? '',
    abertura: cv[COL_ABERTURA] || null,
    conclusao: cv[COL_CONCLUSAO] || null,
    status: cv[COL_STATUS] || '',
    vendor: cv[COL_VENDOR] || '',
    migracao: cv[COL_MIGRACAO] || 'Não',
    integracao: cv[COL_INTEGRACAO] || 'Não',
    rag: cv[COL_RAG] || '',
    tipo: cv[COL_TIPO] || '',
    valor_hora: vhRaw && vhRaw !== 'null' ? parseFloat(vhRaw) : null,
    leadtime: ltRaw && ltRaw !== 'null' ? parseFloat(ltRaw) : null,
    owner: cv[COL_OWNER] || '',
    gp: cv[COL_GP] || '',
    estagio: cv[COL_ESTAGIO] || '',
    expectativa: cv[COL_EXPECTATIVA] || '',
    prevFim: cv[COL_PREV_FIM] || '',
    kickoff: cv[COL_KICKOFF] || '',
    adiamentos: parseInt(cv[COL_ADIAM] ?? '', 10) || 0,
    semcob: valor === 0 || isNaN(parseFloat(valorRaw ?? '')),
  }
}

export async function fetchAllProjects(): Promise<Project[]> {
  if (DATA_SOURCE === 'demo') return gerarProjetosDemo()
  const items = await fetchAllItems()
  return items.map(mapItem)
}

interface LinkedGoLiveItem {
  id: string
  name: string
  column_values: { linked_items?: { id: string; name: string; board?: { id: string } }[] }[]
}

interface TimelineColumnValue {
  id: string
  type: string
  text: string | null
  from?: string
  to?: string
}

interface TimelineItem {
  id: string
  name: string
  column_values: TimelineColumnValue[]
}

interface GoLiveTarget {
  itemId: string
  tarefa: string
  projeto: string
  portfolioId: string
  owner: string
  vendor: string
}

/**
 * Porta fetchGoLives(): fase 1 descobre, nos boards vinculados de cada
 * projeto ativo, qual item é a tarefa de Go Live; fase 2 lê a data dessa
 * tarefa. As duas fases já existem como endpoints específicos no proxy
 * (/api/portfolio/linked-golive e /api/portfolio/timeline) — nada aqui fala
 * com o monday.com diretamente.
 */
export async function fetchGoLiveEvents(ativos: Project[], onProgress?: (msg: string) => void): Promise<GoLiveEvent[]> {
  if (DATA_SOURCE === 'demo') return gerarGoLivesDemo(ativos)
  const alvos: GoLiveTarget[] = []

  onProgress?.('Buscando tarefas de go-live…')
  for (let i = 0; i < ativos.length; i += 8) {
    const lote = ativos.slice(i, i + 8)
    const { items } = await proxyPost<{ items: LinkedGoLiveItem[] }>('/api/portfolio/linked-golive', {
      ids: lote.map((p) => p.id),
    })
    ;(items || []).forEach((it) => {
      const linked = it.column_values?.[0]?.linked_items ?? []
      linked
        .filter((x) => ehGoLive(x.name))
        .forEach((x) => {
          const proj = lote.find((p) => p.id === it.id)
          alvos.push({
            itemId: x.id,
            tarefa: x.name,
            projeto: it.name,
            portfolioId: it.id,
            owner: proj ? proj.owner : '',
            vendor: proj ? proj.vendor : '',
          })
        })
    })
    onProgress?.(`Buscando tarefas de go-live… ${Math.min(i + 8, ativos.length)}/${ativos.length}`)
  }

  if (!alvos.length) return []

  onProgress?.(`Lendo datas de ${alvos.length} go-live(s)…`)
  const eventos: GoLiveEvent[] = []
  for (let i = 0; i < alvos.length; i += 15) {
    const lote = alvos.slice(i, i + 15)
    const { items } = await proxyPost<{ items: TimelineItem[] }>('/api/portfolio/timeline', {
      ids: lote.map((a) => a.itemId),
    })
    ;(items || []).forEach((it) => {
      const alvo = lote.find((a) => a.itemId === it.id)
      if (!alvo) return
      const tl = (it.column_values || []).find((c) => c.type === 'timeline' && (c.from || c.text))
      let ini: string | null | undefined = tl ? tl.from : null
      if (!ini && tl?.text) ini = tl.text.split(' - ')[0]
      if (!ini) {
        const dt = (it.column_values || []).find((c) => c.type === 'date' && c.text)
        if (dt) ini = dt.text?.split(' ')[0]
      }
      if (!ini) return
      const st = (it.column_values || []).find((c) => c.id === 'project_status' || c.id === 'status')
      eventos.push({
        tipo: 'golive',
        data: ini.slice(0, 10),
        projeto: alvo.projeto,
        tarefa: alvo.tarefa,
        portfolioId: alvo.portfolioId,
        owner: alvo.owner,
        vendor: alvo.vendor,
        status: st?.text ?? '',
      })
    })
  }
  onProgress?.('')
  return eventos
}
