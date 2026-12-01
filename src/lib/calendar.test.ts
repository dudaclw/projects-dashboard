import { describe, expect, it } from 'vitest'
import {
  calClasse,
  daysInMonth,
  ehGoLive,
  eventosPrevFim,
  firstWeekday,
  groupEventsByDay,
  normNome,
  type GoLiveEvent,
} from './calendar'
import { makeProject } from './testFactories'

describe('normNome', () => {
  it('remove acentos e pontuação, deixa tudo minúsculo', () => {
    expect(normNome('PÓS GO-LIVE')).toBe('posgolive')
  })

  it('retorna string vazia pra valor nulo/vazio', () => {
    expect(normNome('')).toBe('')
  })
})

describe('ehGoLive', () => {
  it('reconhece variações de "Go Live"', () => {
    expect(ehGoLive('Go Live')).toBe(true)
    expect(ehGoLive('GO-LIVE Cliente X')).toBe(true)
  })

  it('exclui tarefas parecidas que não são o Go Live em si', () => {
    expect(ehGoLive('Pós Go Live')).toBe(false)
    expect(ehGoLive('Acompanhamento Go Live')).toBe(false)
    expect(ehGoLive('Go Live - Hypercare')).toBe(false)
    expect(ehGoLive('Go/No-Go')).toBe(false)
    expect(ehGoLive('Runbook Go Live')).toBe(false)
    expect(ehGoLive('Checklist Go Live')).toBe(false)
  })

  it('rejeita tarefas sem nenhuma relação com go-live', () => {
    expect(ehGoLive('Kickoff')).toBe(false)
  })
})

describe('eventosPrevFim', () => {
  it('gera um evento tipo "prev" por projeto ativo com previsão preenchida', () => {
    const ativos = [makeProject({ id: 'p1', name: 'Projeto A', prevFim: '2026-03-10' })]
    const eventos = eventosPrevFim(ativos)
    expect(eventos).toEqual([
      {
        tipo: 'prev',
        data: '2026-03-10',
        projeto: 'Projeto A',
        tarefa: 'Finalização prevista',
        portfolioId: 'p1',
        owner: '',
        vendor: '',
        status: 'Em andamento',
      },
    ])
  })

  it('ignora projetos sem previsão de finalização', () => {
    expect(eventosPrevFim([makeProject({ prevFim: '' })])).toEqual([])
  })
})

describe('calClasse', () => {
  const hoje = new Date(2026, 2, 15)

  it('previsão vencida (dia no passado) vira cal-prev-late', () => {
    const ev: GoLiveEvent = { tipo: 'prev', data: '', projeto: '', tarefa: '', portfolioId: '', owner: '', vendor: '', status: '' }
    expect(calClasse(ev, new Date(2026, 2, 1), hoje)).toBe('cal-prev-late')
    expect(calClasse(ev, new Date(2026, 2, 20), hoje)).toBe('cal-prev')
  })

  it('go-live com status concluído vira cal-ok independente da data', () => {
    const ev: GoLiveEvent = { tipo: 'golive', data: '', projeto: '', tarefa: '', portfolioId: '', owner: '', vendor: '', status: 'Concluído' }
    expect(calClasse(ev, new Date(2026, 0, 1), hoje)).toBe('cal-ok')
  })

  it('go-live não concluído e atrasado vira cal-late, no futuro vira cal-plan', () => {
    const ev: GoLiveEvent = { tipo: 'golive', data: '', projeto: '', tarefa: '', portfolioId: '', owner: '', vendor: '', status: 'Em andamento' }
    expect(calClasse(ev, new Date(2026, 2, 1), hoje)).toBe('cal-late')
    expect(calClasse(ev, new Date(2026, 2, 20), hoje)).toBe('cal-plan')
  })
})

describe('groupEventsByDay', () => {
  it('agrupa só os eventos do mês/ano pedidos', () => {
    const eventos: GoLiveEvent[] = [
      { tipo: 'golive', data: '2026-03-05', projeto: 'A', tarefa: '', portfolioId: '1', owner: '', vendor: '', status: '' },
      { tipo: 'prev', data: '2026-04-05', projeto: 'B', tarefa: '', portfolioId: '2', owner: '', vendor: '', status: '' },
    ]
    const porDia = groupEventsByDay(eventos, 2026, 2) // março = índice 2
    expect(porDia.get(5)?.length).toBe(1)
    expect(porDia.get(5)?.[0].projeto).toBe('A')
  })

  it('no mesmo dia, go-live sempre aparece antes de previsão', () => {
    const eventos: GoLiveEvent[] = [
      { tipo: 'prev', data: '2026-03-05', projeto: 'Prev', tarefa: '', portfolioId: '1', owner: '', vendor: '', status: '' },
      { tipo: 'golive', data: '2026-03-05', projeto: 'Golive', tarefa: '', portfolioId: '2', owner: '', vendor: '', status: '' },
    ]
    const porDia = groupEventsByDay(eventos, 2026, 2)
    expect(porDia.get(5)?.map((e) => e.tipo)).toEqual(['golive', 'prev'])
  })
})

describe('daysInMonth / firstWeekday', () => {
  it('acerta fevereiro em ano bissexto e não bissexto', () => {
    expect(daysInMonth(2024, 1)).toBe(29)
    expect(daysInMonth(2026, 1)).toBe(28)
  })

  it('firstWeekday retorna o dia da semana (0=domingo) do primeiro dia do mês', () => {
    // 1/mar/2026 é domingo
    expect(firstWeekday(2026, 2)).toBe(0)
  })
})
