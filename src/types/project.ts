export interface Project {
  id: string
  name: string
  updatedAt: string
  lastUpdateText: string
  lastUpdateDate: string
  lastUpdateBy: string
  abertura: string | null
  conclusao: string | null
  status: string
  vendor: string
  migracao: string
  integracao: string
  rag: string
  tipo: string
  valor_hora: number | null
  leadtime: number | null
  owner: string
  gp: string
  estagio: string
  expectativa: string
  prevFim: string
  kickoff: string
  adiamentos: number
  semcob: boolean
}
