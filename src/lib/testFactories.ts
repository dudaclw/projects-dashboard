import type { Project } from '../types/project'

/** Fábrica de Project pra testes — usada por kpis/trend/projectCard. */
export function makeProject(overrides: Partial<Project> = {}): Project {
  return {
    id: '1',
    name: 'Projeto Teste',
    updatedAt: '',
    lastUpdateText: '',
    lastUpdateDate: '',
    lastUpdateBy: '',
    abertura: null,
    conclusao: null,
    status: 'Em andamento',
    vendor: '',
    migracao: 'Não',
    integracao: 'Não',
    rag: '',
    tipo: '',
    valor_hora: null,
    leadtime: null,
    owner: '',
    gp: '',
    estagio: '',
    expectativa: '',
    prevFim: '',
    kickoff: '',
    adiamentos: 0,
    semcob: false,
    ...overrides,
  }
}
