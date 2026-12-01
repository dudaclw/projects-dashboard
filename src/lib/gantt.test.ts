import { describe, expect, it } from 'vitest'
import {
  computeBarGeometry,
  computeGanttRows,
  computeMonthTicks,
  computeOwnerChips,
  computeStatusChips,
  computeTimelineScale,
  computeTrackWidth,
  dateToPercent,
  firstGp,
  firstOwner,
  ganttItems,
  groupGanttRows,
  ragBarTone,
} from './gantt'
import { makeProject } from './testFactories'

describe('ganttItems', () => {
  it('inclui só os 4 status considerados ativos, independente do período', () => {
    const projects = [
      makeProject({ id: 'a', status: 'Em andamento' }),
      makeProject({ id: 'b', status: 'Concluído' }),
      makeProject({ id: 'c', status: 'Não iniciado' }),
      makeProject({ id: 'd', status: 'Cancelado' }),
    ]
    expect(ganttItems(projects).map((p) => p.id)).toEqual(['a', 'c'])
  })
})

describe('firstOwner / firstGp', () => {
  it('pega o primeiro nome antes da vírgula', () => {
    expect(firstOwner(makeProject({ owner: 'Lia Moreira, Otávio' }))).toBe('Lia Moreira')
  })

  it('usa um rótulo padrão quando o campo está vazio', () => {
    expect(firstOwner(makeProject({ owner: '' }))).toBe('Sem responsável')
    expect(firstGp(makeProject({ gp: '' }))).toBe('Sem analista')
  })
})

describe('ragBarTone', () => {
  it('mapeia os 3 status de RAG e um padrão neutro', () => {
    expect(ragBarTone('Atrasado')).toBe('d')
    expect(ragBarTone('Em risco')).toBe('w')
    expect(ragBarTone('Dentro do prazo')).toBe('s')
    expect(ragBarTone('')).toBe('n')
  })
})

describe('computeGanttRows', () => {
  it('usa o kickoff como início quando existe', () => {
    const rows = computeGanttRows([makeProject({ kickoff: '2026-02-01', abertura: '2026-01-01' })])
    expect(rows[0].ini.toISOString().slice(0, 10)).toBe('2026-02-01')
    expect(rows[0].est).toBe(false)
  })

  it('cai pra abertura quando não há kickoff, e marca como estimado', () => {
    const rows = computeGanttRows([makeProject({ kickoff: '', abertura: '2026-01-15' })])
    expect(rows[0].ini.toISOString().slice(0, 10)).toBe('2026-01-15')
    expect(rows[0].est).toBe(true)
  })

  it('marca nod=true quando não há previsão de finalização', () => {
    const rows = computeGanttRows([makeProject({ abertura: '2026-01-01', prevFim: '' })])
    expect(rows[0].nod).toBe(true)
    expect(rows[0].fim).toBeNull()
  })

  it('descarta itens sem nenhuma data de início utilizável', () => {
    const rows = computeGanttRows([makeProject({ kickoff: '', abertura: null })])
    expect(rows).toEqual([])
  })
})

describe('groupGanttRows', () => {
  it('agrupa por implantador e ordena cada grupo por data de início', () => {
    const rows = computeGanttRows([
      makeProject({ id: 'depois', owner: 'Ana', abertura: '2026-03-01' }),
      makeProject({ id: 'antes', owner: 'Ana', abertura: '2026-01-01' }),
      makeProject({ id: 'unico', owner: 'Bruno', abertura: '2026-02-01' }),
    ])
    const groups = groupGanttRows(rows)
    expect(groups.find((g) => g.owner === 'Ana')?.rows.map((r) => r.project.id)).toEqual(['antes', 'depois'])
  })

  it('ordena os grupos por volume decrescente', () => {
    const rows = computeGanttRows([
      makeProject({ owner: 'Pouco', abertura: '2026-01-01' }),
      makeProject({ owner: 'Muito', abertura: '2026-01-01' }),
      makeProject({ owner: 'Muito', abertura: '2026-01-02' }),
    ])
    expect(groupGanttRows(rows).map((g) => g.owner)).toEqual(['Muito', 'Pouco'])
  })
})

describe('computeTimelineScale / dateToPercent', () => {
  const today = new Date(2026, 2, 15) // 15/mar/2026

  it('a janela sempre inclui hoje, mesmo sem nenhuma linha', () => {
    const scale = computeTimelineScale([], today)
    expect(scale.min <= today && today <= scale.max).toBe(true)
  })

  it('início da janela é o primeiro dia do mês mais cedo entre as linhas', () => {
    const rows = computeGanttRows([makeProject({ abertura: '2026-01-15' })])
    const scale = computeTimelineScale(rows, today)
    expect(scale.min.getFullYear()).toBe(2026)
    expect(scale.min.getMonth()).toBe(0)
    expect(scale.min.getDate()).toBe(1)
  })

  it('dateToPercent mapeia o início da janela pra 0% e cresce com o tempo', () => {
    const rows = computeGanttRows([makeProject({ abertura: '2026-01-15' })])
    const scale = computeTimelineScale(rows, today)
    expect(dateToPercent(scale, scale.min)).toBe(0)
    expect(dateToPercent(scale, today)).toBeGreaterThan(0)
  })
})

describe('computeMonthTicks / computeTrackWidth', () => {
  it('gera uma marcação por mês dentro da janela', () => {
    const today = new Date(2026, 0, 15)
    const rows = computeGanttRows([makeProject({ abertura: '2026-01-01' })])
    const scale = computeTimelineScale(rows, today)
    const ticks = computeMonthTicks(scale)
    expect(ticks.length).toBeGreaterThan(0)
    expect(ticks[0].label).toContain('/26')
  })

  it('a largura do trilho cresce com o número de meses', () => {
    const today = new Date(2026, 0, 15)
    const rows = computeGanttRows([makeProject({ abertura: '2026-01-01' })])
    const scale = computeTimelineScale(rows, today)
    expect(computeTrackWidth(scale)).toBeGreaterThan(0)
  })
})

describe('computeBarGeometry', () => {
  const today = new Date(2026, 2, 15)

  it('projeto atrasado (fim no passado) é marcado como overdue', () => {
    const rows = computeGanttRows([makeProject({ abertura: '2026-01-01', prevFim: '2026-02-01' })])
    const scale = computeTimelineScale(rows, today)
    const geo = computeBarGeometry(rows[0], scale, today)
    expect(geo.overdue).toBe(true)
    expect(geo.dateLabel).toBe('01/02')
  })

  it('sem data de entrega, a barra se estende até hoje e mostra "—"', () => {
    const rows = computeGanttRows([makeProject({ abertura: '2026-01-01', prevFim: '' })])
    const scale = computeTimelineScale(rows, today)
    const geo = computeBarGeometry(rows[0], scale, today)
    expect(geo.overdue).toBe(false)
    expect(geo.dateLabel).toBe('—')
  })

  it('barra nunca fica com largura zero (mínimo de 0.6%)', () => {
    const rows = computeGanttRows([makeProject({ abertura: '2026-03-15', prevFim: '2026-03-15' })])
    const scale = computeTimelineScale(rows, today)
    const geo = computeBarGeometry(rows[0], scale, today)
    expect(geo.width).toBeGreaterThanOrEqual(0.6)
  })
})

describe('computeStatusChips / computeOwnerChips', () => {
  it('o chip "Todos" sempre vem primeiro com a contagem total', () => {
    const items = [makeProject({ status: 'Em andamento' }), makeProject({ status: 'Bloqueado' })]
    const chips = computeStatusChips(items)
    expect(chips[0]).toEqual({ label: 'Todos', count: 2, short: 'Todos' })
  })

  it('chips de owner truncam pro primeiro nome, mas o label completo é preservado pro filtro', () => {
    const items = [makeProject({ owner: 'Marina Souza Lima' })]
    const chips = computeOwnerChips(items)
    const chip = chips.find((c) => c.label === 'Marina Souza Lima')
    expect(chip?.short).toBe('Marina')
  })
})
