import { describe, expect, it } from 'vitest'
import type { PeriodFilter } from './kpis'
import { computeAnalistaStats, computeGpStats, shortenName } from './peopleCharts'
import { makeProject } from './testFactories'

const period: PeriodFilter = { startMonth: 1, startYear: 2026, endMonth: 3, endYear: 2026 }

describe('computeGpStats', () => {
  it('conta concluídos por data de conclusão no período e em andamento por status atual', () => {
    const projects = [
      makeProject({ gp: 'Lia Moreira', conclusao: '2026-02-10', status: 'Concluído' }),
      makeProject({ gp: 'Lia Moreira', status: 'Em andamento' }),
      makeProject({ gp: 'Otávio Ramos', status: 'Bloqueado' }),
    ]
    const stats = computeGpStats(projects, period)
    expect(stats.find((s) => s.name === 'Lia Moreira')).toEqual({ name: 'Lia Moreira', concluidos: 1, emAndamento: 1 })
    expect(stats.find((s) => s.name === 'Otávio Ramos')).toEqual({ name: 'Otávio Ramos', concluidos: 0, emAndamento: 1 })
  })

  it('um projeto com múltiplos GPs (separados por vírgula) conta pra cada um', () => {
    const projects = [makeProject({ gp: 'Lia Moreira, Otávio Ramos', status: 'Em andamento' })]
    const stats = computeGpStats(projects, period)
    expect(stats.map((s) => s.name).sort()).toEqual(['Lia Moreira', 'Otávio Ramos'])
    expect(stats.every((s) => s.emAndamento === 1)).toBe(true)
  })

  it('ordena por total (concluídos + em andamento) decrescente', () => {
    const projects = [
      makeProject({ gp: 'Pouco', status: 'Em andamento' }),
      makeProject({ gp: 'Muito', status: 'Em andamento' }),
      makeProject({ gp: 'Muito', conclusao: '2026-02-01' }),
    ]
    const stats = computeGpStats(projects, period)
    expect(stats.map((s) => s.name)).toEqual(['Muito', 'Pouco'])
  })

  it('exclui quem não tem nenhuma contagem e projetos sem GP preenchido', () => {
    const projects = [makeProject({ gp: '', status: 'Concluído', conclusao: '2020-01-01' })]
    expect(computeGpStats(projects, period)).toEqual([])
  })

  it('exclui projetos cancelados de tudo', () => {
    const projects = [makeProject({ gp: 'Lia Moreira', status: 'Cancelado' })]
    expect(computeGpStats(projects, period)).toEqual([])
  })
})

describe('computeAnalistaStats', () => {
  it('usa o campo owner em vez de gp', () => {
    const projects = [makeProject({ owner: 'Nina Castro', status: 'Em andamento' })]
    expect(computeAnalistaStats(projects, period)).toEqual([{ name: 'Nina Castro', concluidos: 0, emAndamento: 1 }])
  })

  it('conta cada analista de um campo com vários nomes separados por vírgula', () => {
    const projects = [
      makeProject({ owner: 'Nina Castro, Paulo Nunes', status: 'Em andamento' }),
      makeProject({ owner: 'Paulo Nunes', status: 'Em andamento' }),
    ]
    const stats = computeAnalistaStats(projects, period)
    expect(stats.find((s) => s.name === 'Paulo Nunes')?.emAndamento).toBe(2)
    expect(stats.find((s) => s.name === 'Nina Castro')?.emAndamento).toBe(1)
  })
})

describe('shortenName', () => {
  it('abrevia pro primeiro nome + inicial do sobrenome', () => {
    expect(shortenName('Marina Souza Lima')).toBe('Marina S.')
  })

  it('mantém como está quando só há um nome', () => {
    expect(shortenName('Adriel')).toBe('Adriel')
  })
})
