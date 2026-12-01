import { describe, expect, it } from 'vitest'
import type { PeriodFilter } from './kpis'
import {
  computeConcluidosMes,
  daysSince,
  diasEmAberto,
  formatDateDisplay,
  groupProjectsForList,
  initials,
  parseMondayDate,
  ragBarClass,
  ragInfo,
  sortCards,
  timeAgo,
} from './projectCard'
import { makeProject } from './testFactories'

describe('parseMondayDate', () => {
  it('mantém uma data já em ISO inalterada (idempotente)', () => {
    expect(parseMondayDate('2026-03-05')).toBe('2026-03-05')
  })

  it('converte o formato de texto do monday ("5 09:00/03/26") pra ISO', () => {
    expect(parseMondayDate('5 09:00/03/26')).toBe('2026-03-05')
  })

  it('retorna string vazia pra valor nulo ou vazio', () => {
    expect(parseMondayDate(null)).toBe('')
    expect(parseMondayDate('')).toBe('')
  })
})

describe('formatDateDisplay', () => {
  it('formata uma data ISO como DD/MM/AA', () => {
    expect(formatDateDisplay('2026-03-05')).toEqual({ text: '05/03/26', missing: false })
  })

  it('formata uma data em texto cru do monday também', () => {
    expect(formatDateDisplay('5 09:00/03/26')).toEqual({ text: '05/03/26', missing: false })
  })

  it('marca como "missing" quando não há data', () => {
    expect(formatDateDisplay(null)).toEqual({ text: '—', missing: true })
    expect(formatDateDisplay('')).toEqual({ text: '—', missing: true })
  })
})

describe('initials', () => {
  it('pega a primeira letra do primeiro e do segundo nome', () => {
    expect(initials('Marina Souza Lima')).toBe('MS')
  })

  it('usa só uma letra quando só há um nome', () => {
    expect(initials('Adriel')).toBe('A')
  })

  it('retorna "?" quando não há nome', () => {
    expect(initials('')).toBe('?')
  })
})

describe('daysSince', () => {
  it('retorna um valor sentinela alto quando não há data de referência', () => {
    expect(daysSince(null)).toBe(99999)
  })

  it('calcula dias corridos desde uma data passada', () => {
    const tenDaysAgo = new Date(Date.now() - 10 * 86400000).toISOString()
    expect(daysSince(tenDaysAgo)).toBe(10)
  })
})

describe('timeAgo', () => {
  it('retorna "Sem registro" quando não há data', () => {
    expect(timeAgo(null)).toBe('Sem registro')
  })

  it('formata minutos e horas recentes', () => {
    expect(timeAgo(new Date(Date.now() - 5 * 60000).toISOString())).toBe('5 min atrás')
    expect(timeAgo(new Date(Date.now() - 3 * 3600000).toISOString())).toBe('3h atrás')
  })

  it('formata dias e meses', () => {
    expect(timeAgo(new Date(Date.now() - 5 * 86400000).toISOString())).toBe('5 dias atrás')
  })
})

describe('diasEmAberto', () => {
  it('retorna traço quando não há data de abertura', () => {
    expect(diasEmAberto(null)).toBe('—')
  })

  it('calcula dias em aberto a partir de hoje', () => {
    const tenDaysAgo = new Date(Date.now() - 10 * 86400000).toISOString()
    expect(diasEmAberto(tenDaysAgo)).toBe('10 dias')
  })
})

describe('ragBarClass / ragInfo', () => {
  it('mapeia "Dentro do prazo" pra classe e texto ok', () => {
    expect(ragBarClass('Dentro do prazo')).toBe('pbar-ok')
    expect(ragInfo('Dentro do prazo')).toEqual({ cls: 'rag-ok', text: '✓ No prazo' })
  })

  it('mapeia "Em risco" pra classe e texto de risco', () => {
    expect(ragBarClass('Em risco')).toBe('pbar-risk')
    expect(ragInfo('Em risco')).toEqual({ cls: 'rag-risk', text: '⚠ Em risco' })
  })

  it('mapeia "Atrasado" pra classe e texto de atraso', () => {
    expect(ragBarClass('Atrasado')).toBe('pbar-late')
    expect(ragInfo('Atrasado')).toEqual({ cls: 'rag-late', text: '✕ Atrasado' })
  })

  it('sem rag vira traço, não vazio', () => {
    expect(ragInfo('')).toEqual({ cls: 'rag-na', text: '—' })
  })

  it('valor de rag desconhecido aparece como o próprio texto', () => {
    expect(ragInfo('Pausado pelo cliente')).toEqual({ cls: 'rag-na', text: 'Pausado pelo cliente' })
  })
})

describe('sortCards', () => {
  const items = [
    makeProject({ id: 'a', abertura: '2026-03-01', owner: 'Teo Barros', gp: 'Lia Moreira' }),
    makeProject({ id: 'b', abertura: '2026-01-01', owner: 'Rita Gomes', gp: 'Otávio Ramos' }),
  ]

  it('"antigo": mais antigo primeiro (compara a data de abertura como string)', () => {
    expect(sortCards(items, 'antigo').map((p) => p.id)).toEqual(['b', 'a'])
  })

  it('"implantador": ordena pelo primeiro nome do owner', () => {
    expect(sortCards(items, 'implantador').map((p) => p.id)).toEqual(['b', 'a'])
  })

  it('"gp": ordena pelo primeiro nome do gp', () => {
    expect(sortCards(items, 'gp').map((p) => p.id)).toEqual(['a', 'b'])
  })

  it('"desatualizado": projeto sem nenhum registro de update vem primeiro', () => {
    const withStale = [
      makeProject({ id: 'fresh', lastUpdateDate: new Date().toISOString() }),
      makeProject({ id: 'stale' }), // sem lastUpdateDate nem updatedAt -> daysSince = 99999
    ]
    expect(sortCards(withStale, 'desatualizado').map((p) => p.id)).toEqual(['stale', 'fresh'])
  })

  it('não modifica o array original', () => {
    const original = [...items]
    sortCards(items, 'antigo')
    expect(items).toEqual(original)
  })
})

describe('groupProjectsForList', () => {
  const period: PeriodFilter = { startMonth: 1, startYear: 2026, endMonth: 3, endYear: 2026 }

  it('agrupa por status e por concluídos no último mês do período', () => {
    const projects = [
      makeProject({ id: 'p1', status: 'Em andamento' }),
      makeProject({ id: 'p2', status: 'Em Pausa' }),
      makeProject({ id: 'p3', status: 'Bloqueado' }),
      makeProject({ id: 'p4', status: 'Concluído', conclusao: '2026-03-10' }),
      makeProject({ id: 'p5', status: 'Cancelado' }),
    ]
    const groups = groupProjectsForList(projects, period, 'antigo')
    const byKey = Object.fromEntries(groups.map((g) => [g.key, g.items.map((p) => p.id)]))

    expect(byKey.__concluidos__).toEqual(['p4'])
    expect(byKey['Em andamento']).toEqual(['p1'])
    expect(byKey['Em Pausa']).toEqual(['p2'])
    expect(byKey['Bloqueado']).toEqual(['p3'])
    expect(groups.some((g) => g.items.some((p) => p.id === 'p5'))).toBe(false)
  })

  it('omite grupos vazios em vez de retornar uma entrada sem itens', () => {
    const groups = groupProjectsForList([makeProject({ status: 'Bloqueado' })], period, 'antigo')
    expect(groups.map((g) => g.key)).toEqual(['Bloqueado'])
  })

  it('retorna lista vazia quando não há nenhum projeto ativo no período', () => {
    expect(groupProjectsForList([], period, 'antigo')).toEqual([])
  })
})

describe('computeConcluidosMes', () => {
  const period: PeriodFilter = { startMonth: 1, startYear: 2026, endMonth: 3, endYear: 2026 }

  it('inclui só projetos com previsão de finalização dentro do último mês do período', () => {
    const projects = [
      makeProject({ id: 'dentro', prevFim: '2026-03-15' }),
      makeProject({ id: 'antes', prevFim: '2026-02-20' }),
      makeProject({ id: 'depois', prevFim: '2026-04-01' }),
      makeProject({ id: 'sem-previsao', prevFim: '' }),
    ]
    const result = computeConcluidosMes(projects, period)
    expect(result.items.map((p) => p.id)).toEqual(['dentro'])
  })

  it('ordena por data de previsão de finalização, crescente', () => {
    const projects = [
      makeProject({ id: 'depois', prevFim: '2026-03-25' }),
      makeProject({ id: 'antes', prevFim: '2026-03-05' }),
    ]
    const result = computeConcluidosMes(projects, period)
    expect(result.items.map((p) => p.id)).toEqual(['antes', 'depois'])
  })

  it('exclui projetos cancelados mesmo com previsão dentro do mês', () => {
    const projects = [makeProject({ prevFim: '2026-03-15', status: 'Cancelado' })]
    expect(computeConcluidosMes(projects, period).items).toEqual([])
  })

  it('rotula o mês com ano de 4 dígitos', () => {
    expect(computeConcluidosMes([], period).mesLabel).toBe('Mar/2026')
  })
})
