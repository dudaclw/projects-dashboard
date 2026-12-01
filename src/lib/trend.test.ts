import { describe, expect, it } from 'vitest'
import { makeProject } from './testFactories'
import { computeAndamentoTrend, computeNovosConcluidosPorMes } from './trend'
import type { PeriodFilter } from './kpis'

const period: PeriodFilter = { startMonth: 1, startYear: 2026, endMonth: 3, endYear: 2026 }

describe('computeAndamentoTrend', () => {
  it('gera um ponto por mês do período, rotulado', () => {
    const trend = computeAndamentoTrend([], period)
    expect(trend.map((t) => t.key)).toEqual(['2026-01', '2026-02', '2026-03'])
    expect(trend.map((t) => t.label)).toEqual(['Jan/26', 'Fev/26', 'Mar/26'])
  })

  it('conta um projeto como ativo do mês de abertura até o mês de conclusão (exclusive)', () => {
    const projects = [makeProject({ abertura: '2026-01-10', conclusao: '2026-02-15' })]
    const trend = computeAndamentoTrend(projects, period)
    // Jan: aberto e sem conclusão até o fim do mês -> ativo
    // Fev: conclusão (15) é antes do fim do mês (28) -> não conta mais
    // Mar: já concluído -> não conta
    expect(trend.map((t) => t.value)).toEqual([1, 0, 0])
  })

  it('conta um projeto sem data de conclusão como ativo em todos os meses após a abertura', () => {
    const projects = [makeProject({ abertura: '2026-02-01', conclusao: null })]
    const trend = computeAndamentoTrend(projects, period)
    expect(trend.map((t) => t.value)).toEqual([0, 1, 1])
  })

  it('ignora projetos cancelados mesmo que tenham data de abertura no período', () => {
    const projects = [makeProject({ abertura: '2026-01-01', status: 'Cancelado' })]
    const trend = computeAndamentoTrend(projects, period)
    expect(trend.every((t) => t.value === 0)).toBe(true)
  })
})

describe('computeNovosConcluidosPorMes', () => {
  it('conta novos pela data de abertura e concluídos pela data de conclusão, mês a mês', () => {
    const projects = [
      makeProject({ id: 'a', abertura: '2026-01-15' }),
      makeProject({ id: 'b', abertura: '2026-02-01', conclusao: '2026-02-20' }),
      makeProject({ id: 'c', conclusao: '2026-03-05' }),
    ]
    const result = computeNovosConcluidosPorMes(projects, period)
    expect(result.novos).toEqual([1, 1, 0])
    expect(result.concluidos).toEqual([0, 1, 1])
  })

  it('ignora projetos cancelados', () => {
    const projects = [makeProject({ abertura: '2026-01-01', status: 'Cancelado' })]
    const result = computeNovosConcluidosPorMes(projects, period)
    expect(result.novos).toEqual([0, 0, 0])
  })

  it('usa os mesmos rótulos de mês do computeAndamentoTrend', () => {
    expect(computeNovosConcluidosPorMes([], period).labels).toEqual(['Jan/26', 'Fev/26', 'Mar/26'])
  })
})
