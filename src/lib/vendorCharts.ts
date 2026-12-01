import type { Project } from '../types/project'

export interface ChartSeries {
  labels: string[]
  data: number[]
  colors: string[]
}

// Plataformas implantadas, mais "Interno" para serviços sem plataforma (consultoria, treinamento).
const VENDORS = ['Atlas', 'Nimbus', 'Orbit', 'Pulse', 'Vertex', 'Interno']
const VENDOR_COLORS = ['#fdab3d', '#00c875', '#333333', '#784bd1', '#FF5C35', '#1772F4']

/** Porta o cálculo de "VENDOR charts" de recalculate() — passa `abertos` ou
 * `concluidos` (de filterProjectsForPeriod) conforme o gráfico. */
export function computeVendorBarData(projects: Project[]): ChartSeries {
  return {
    labels: VENDORS,
    data: VENDORS.map((v) => projects.filter((p) => p.vendor === v).length),
    colors: VENDOR_COLORS,
  }
}

const PRODUTO_VENDORS = ['Atlas', 'Nimbus', 'Orbit', 'Pulse', 'Vertex']
const PRODUTO_COLORS = ['#fdab3d', '#00c875', '#333333', '#784bd1', '#FF5C35']

/** Porta "PRODUTO (rosca)" — recebe `abertos`. */
export function computeProdutoData(abertos: Project[]): ChartSeries {
  return {
    labels: PRODUTO_VENDORS,
    data: PRODUTO_VENDORS.map((v) => abertos.filter((p) => p.vendor === v).length),
    colors: PRODUTO_COLORS,
  }
}

const ESTAGIO_ORDER = ['Boas vindas', 'Pré-Kickoff', 'Kickoff', 'Implementação', 'Homologação', 'Go Live', 'Hypercare', 'Concluído']
const ESTAGIO_COLORS: Record<string, string> = {
  'Boas vindas': '#EEA9DF',
  'Pré-Kickoff': '#005f73',
  Kickoff: '#1772F4',
  Implementação: '#784bd1',
  Homologação: '#FFE700',
  'Go Live': '#F97316',
  Hypercare: '#EF4444',
  Concluído: '#10B981',
}

/** Porta "ESTÁGIO (rosca)" — ordem fixa pros estágios conhecidos, qualquer
 * estágio não mapeado entra no final. Recebe `abertos`. */
export function computeEstagioData(abertos: Project[]): ChartSeries {
  const counts: Record<string, number> = {}
  abertos.forEach((p) => {
    if (p.estagio) counts[p.estagio] = (counts[p.estagio] || 0) + 1
  })

  const known = new Set(ESTAGIO_ORDER)
  const unknown = Object.keys(counts).filter((e) => !known.has(e))
  const labels = [...ESTAGIO_ORDER.filter((e) => counts[e] > 0), ...unknown.filter((e) => counts[e] > 0)]

  return {
    labels,
    data: labels.map((e) => counts[e] || 0),
    colors: labels.map((e) => ESTAGIO_COLORS[e] || '#94A3B8'),
  }
}

const RAG_LABELS = ['Dentro do prazo', 'Em risco', 'Atrasado']
const RAG_COLORS = ['#10B981', '#F59E0B', '#EF4444']

/** Porta "RAG (projetos em andamento hoje)" — recebe `emAndamento`. */
export function computeRagData(emAndamento: Project[]): ChartSeries {
  return {
    labels: RAG_LABELS,
    data: RAG_LABELS.map((r) => emAndamento.filter((p) => p.rag === r).length),
    colors: RAG_COLORS,
  }
}

const TIPO_PALETTE = ['#1772F4', '#EEA9DF', '#FFE700', '#001D2F', '#10B981', '#F97316', '#8B5CF6', '#EC4899']

/**
 * Porta "Tipo de serviço" — ordenado por contagem desc. A cor cicla pela
 * paleta em vez de cortar (`.slice()`, como no original) — com mais de 8
 * tipos distintos o original deixaria cor `undefined` a partir do 9º.
 */
export function computeTipoData(abertos: Project[]): ChartSeries {
  const counts: Record<string, number> = {}
  abertos.forEach((p) => {
    counts[p.tipo] = (counts[p.tipo] || 0) + 1
  })
  const labels = Object.keys(counts).sort((a, b) => counts[b] - counts[a])
  return {
    labels,
    data: labels.map((t) => counts[t]),
    colors: labels.map((_, i) => TIPO_PALETTE[i % TIPO_PALETTE.length]),
  }
}

export interface GroupedBarData {
  labels: string[]
  seriesA: number[]
  seriesB: number[]
}

/**
 * Porta "VENDOR GROUPED" — vendors derivados dos próprios dados (não uma
 * lista fixa), ordenados pelo total combinado (em andamento + concluídos)
 * decrescente. `emAndamento` e `concluidos` vêm de filterProjectsForPeriod.
 */
export function computeVendorGroupedData(emAndamento: Project[], concluidos: Project[]): GroupedBarData {
  const vendorOf = (p: Project) => p.vendor || 'Sem vendor'
  const vendorSet = new Set<string>()
  emAndamento.forEach((p) => vendorSet.add(vendorOf(p)))
  concluidos.forEach((p) => vendorSet.add(vendorOf(p)))

  const countFor = (list: Project[], v: string) => list.filter((p) => vendorOf(p) === v).length

  const labels = [...vendorSet].sort((a, b) => {
    const ta = countFor(emAndamento, a) + countFor(concluidos, a)
    const tb = countFor(emAndamento, b) + countFor(concluidos, b)
    return tb - ta
  })

  return {
    labels,
    seriesA: labels.map((v) => countFor(emAndamento, v)),
    seriesB: labels.map((v) => countFor(concluidos, v)),
  }
}

const VENDORS_VH = PRODUTO_VENDORS
const VENDOR_COLORS_VH = PRODUTO_COLORS

function average(vals: number[]): number | null {
  if (!vals.length) return null
  return Number((vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(2))
}

/** Porta "VALOR DA HORA médio por vendor" — só projetos concluídos com valor
 * da hora válido e > 0. Vendors sem nenhum dado são omitidos do resultado. */
export function computeValorHoraData(concluidos: Project[]): ChartSeries {
  const raw = VENDORS_VH.map((v) => {
    const vals = concluidos
      .filter((p) => p.vendor === v && p.valor_hora !== null && p.valor_hora > 0)
      .map((p) => p.valor_hora as number)
    return average(vals)
  })
  const filtered = VENDORS_VH.map((l, i) => ({ l, v: raw[i], c: VENDOR_COLORS_VH[i] })).filter((x) => x.v !== null && x.v > 0)
  return {
    labels: filtered.map((x) => x.l),
    data: filtered.map((x) => x.v as number),
    colors: filtered.map((x) => x.c),
  }
}

/** Porta "LEAD TIME médio por vendor" — só projetos concluídos com leadtime
 * calculado. Vendors sem nenhum dado são omitidos do resultado. */
export function computeLeadTimeData(concluidos: Project[]): ChartSeries {
  const raw = VENDORS_VH.map((v) => {
    const vals = concluidos.filter((p) => p.vendor === v && p.leadtime !== null).map((p) => p.leadtime as number)
    return average(vals)
  })
  const filtered = VENDORS_VH.map((l, i) => ({ l, v: raw[i], c: VENDOR_COLORS_VH[i] })).filter((x) => x.v !== null)
  return {
    labels: filtered.map((x) => x.l),
    data: filtered.map((x) => x.v as number),
    colors: filtered.map((x) => x.c),
  }
}
