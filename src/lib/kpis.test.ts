import { describe, expect, it } from 'vitest'
import type { Project } from '../types/project'
import { makeProject } from './testFactories'
import { computeKpis, type PeriodFilter } from './kpis'

// Período: Jan/2026 a Mar/2026 — mês de referência do delta é sempre o
// último mês do período (Mar/2026) vs. o mês imediatamente anterior (Fev/2026).
const period: PeriodFilter = { startMonth: 1, startYear: 2026, endMonth: 3, endYear: 2026 }

const projects: Project[] = [
  makeProject({ id: 'p1', abertura: '2026-01-15', status: 'Em andamento' }),
  makeProject({
    id: 'p2',
    abertura: '2026-02-10',
    conclusao: '2026-02-20',
    status: 'Concluído',
  }),
  makeProject({ id: 'p3', abertura: '2026-03-05', status: 'Em andamento', migracao: 'Sim' }),
  makeProject({
    id: 'p4',
    abertura: '2026-03-20',
    status: 'Bloqueado',
    integracao: 'Sim',
    semcob: true,
  }),
  // Fora do período de "abertos", mas deveria ser ignorado inteiramente por estar Cancelado.
  makeProject({ id: 'p5', abertura: '2026-01-02', status: 'Cancelado' }),
]

describe('computeKpis', () => {
  const kpis = computeKpis(projects, period)

  it('conta abertos pela data de abertura dentro do período, ignorando cancelados', () => {
    // p1, p2 e p3 e p4 abrem dentro de Jan-Mar/2026; p5 é descartado por estar Cancelado.
    expect(kpis.abertos.total).toBe(4)
  })

  it('conta em andamento pelo status atual, independente da data de abertura', () => {
    // p1 (Em andamento) + p3 (Em andamento) + p4 (Bloqueado); p2 já está Concluído.
    expect(kpis.emAndamento.total).toBe(3)
  })

  it('conta concluídos pela data de conclusão dentro do período', () => {
    expect(kpis.concluidos.total).toBe(1)
  })

  it('migração e integração são subconjuntos de abertos', () => {
    expect(kpis.migracao.total).toBe(1) // só p3
    expect(kpis.integracao.total).toBe(1) // só p4
  })

  it('sem cobrança respeita a flag semcob já calculada em mapItem', () => {
    expect(kpis.semCobranca.total).toBe(1) // só p4
  })

  it('delta usa sempre o último mês do período vs. o mês imediatamente anterior', () => {
    // abertos em Mar/2026: p3 e p4 (curr=2) · abertos em Fev/2026: p2 (prev=1)
    expect(kpis.abertos.curr).toBe(2)
    expect(kpis.abertos.prev).toBe(1)
    expect(kpis.abertos.deltaPct).toBe(100)
    expect(kpis.currLabel).toBe('Mar/26')
    expect(kpis.prevLabel).toBe('Fev/26')
  })

  it('deltaPct é null quando o mês anterior não tem nenhum item de referência', () => {
    // migração: curr=1 (p3, aberto em março) · prev=0 (nenhum aberto em fevereiro com migração=Sim)
    expect(kpis.migracao.deltaPct).toBeNull()
  })

  it('documenta uma limitação conhecida: "em andamento" do mês anterior usa o status ATUAL do projeto, não o histórico', () => {
    // p6 estava ativo até ser concluído em março — mas como só existe o status
    // de hoje (sem histórico), ele não entra nem no "em andamento" atual nem
    // no "em andamento" do mês anterior, mesmo tendo estado ativo até Fev/2026.
    const withHistoricallyActive = [
      ...projects,
      makeProject({ id: 'p6', abertura: '2026-01-05', conclusao: '2026-03-10', status: 'Concluído' }),
    ]
    const result = computeKpis(withHistoricallyActive, period)
    expect(result.emAndamento.curr).toBe(3)
    expect(result.emAndamento.prev).toBe(3) // p6 não é contado, é a mesma limitação do dashboard original
  })
})
