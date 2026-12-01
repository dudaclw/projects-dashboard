import { describe, expect, it } from 'vitest'
import { gerarGoLivesDemo, gerarProjetosDemo, PLATAFORMAS } from './demoData'
import { GANTT_STATUSES } from './gantt'
import { STATUS_ATIVOS } from './periodFilters'

const HOJE = new Date(2026, 11, 1)
const STATUS_CONHECIDOS = new Set([...GANTT_STATUSES, ...STATUS_ATIVOS, 'Concluído', 'Cancelado'])
const DATA_ISO = /^\d{4}-\d{2}-\d{2}$/

describe('gerarProjetosDemo', () => {
  const projetos = gerarProjetosDemo(HOJE)

  it('é determinístico para a mesma data de referência', () => {
    expect(gerarProjetosDemo(HOJE)).toEqual(projetos)
  })

  it('gera projetos com ids únicos e status conhecidos', () => {
    expect(projetos.length).toBeGreaterThan(50)
    expect(new Set(projetos.map((p) => p.id)).size).toBe(projetos.length)
    projetos.forEach((p) => expect(STATUS_CONHECIDOS.has(p.status)).toBe(true))
  })

  it('tem projetos em todas as situações que o dashboard mostra', () => {
    const status = new Set(projetos.map((p) => p.status))
    for (const s of ['Em andamento', 'Concluído', 'Cancelado']) expect(status.has(s)).toBe(true)
  })

  it('mantém as datas coerentes com hoje', () => {
    projetos.forEach((p) => {
      expect(p.abertura).toMatch(DATA_ISO)
      expect(new Date(`${p.abertura}T00:00:00`) <= HOJE).toBe(true)
      if (p.status === 'Concluído') {
        expect(p.conclusao).toMatch(DATA_ISO)
        expect(new Date(`${p.conclusao}T00:00:00`) <= HOJE).toBe(true)
        expect(p.leadtime).toBeGreaterThan(0)
      } else {
        expect(p.conclusao).toBeNull()
        expect(p.leadtime).toBeNull()
      }
    })
  })

  it('usa só plataformas fictícias', () => {
    const permitidas = new Set<string>([...PLATAFORMAS, 'Interno'])
    projetos.forEach((p) => expect(permitidas.has(p.vendor)).toBe(true))
  })
})

describe('gerarGoLivesDemo', () => {
  it('cria um Go Live antes da previsão de fim de cada projeto adiantado', () => {
    const ativos = gerarProjetosDemo(HOJE).filter((p) => STATUS_ATIVOS.includes(p.status))
    const eventos = gerarGoLivesDemo(ativos, HOJE)
    expect(eventos.length).toBeGreaterThan(0)
    eventos.forEach((ev) => {
      const projeto = ativos.find((p) => p.id === ev.portfolioId)!
      expect(ev.tipo).toBe('golive')
      expect(ev.data < projeto.prevFim).toBe(true)
    })
  })
})
