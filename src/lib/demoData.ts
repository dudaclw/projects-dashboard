import type { Project } from '../types/project'
import type { GoLiveEvent } from './calendar'

/**
 * Dados fictícios para o modo demonstração. Empresas, pessoas e plataformas
 * são inventadas; datas são geradas em relação a `hoje`, então o dashboard
 * sempre parece atual. O gerador é determinístico: a mesma data de referência
 * gera exatamente os mesmos projetos.
 */

export const PLATAFORMAS = ['Atlas', 'Nimbus', 'Orbit', 'Pulse', 'Vertex'] as const

const GERENTES = ['Ana Ribeiro', 'Bruno Teixeira', 'Carla Mendes', 'Diego Fontana']
const ANALISTAS = ['Elisa Moura', 'Felipe Andrade', 'Gabriela Lins', 'Henrique Prado', 'Isabela Rocha', 'Júlio Campos']
const CLIENTES = [
  'Aurora Seguros', 'Boreal Logística', 'Cais Alimentos', 'Delta Educação', 'Estrela Varejo',
  'Fluxo Telecom', 'Granito Construtora', 'Horizonte Saúde', 'Ipê Cosméticos', 'Jacarandá Imóveis',
  'Kairós Tecnologia', 'Lumen Energia', 'Maré Turismo', 'Norte Agro', 'Órbita Fintech',
  'Prisma Moda', 'Quartzo Mineração', 'Raiz Cooperativa', 'Safira Joias', 'Trilha Esportes',
  'Urbe Mobilidade', 'Vale Bebidas', 'Vento Sul Transportes', 'Zênite Farma', 'Alvorada Hotéis',
  'Bambu Papelaria', 'Coral Odontologia', 'Duna Têxtil', 'Eco Vidros', 'Farol Contabilidade',
  'Guará Pet', 'Hélice Drones', 'Ilha Café', 'Jade Ótica', 'Lago Azul Clínicas', 'Mosaico Arquitetura',
]
const TIPOS: [string, number][] = [
  ['Implantação', 5],
  ['Migração', 2],
  ['Integração', 2],
  ['Consultoria', 1],
  ['Treinamento', 1],
]
const ESTAGIOS_ATIVOS = ['Boas vindas', 'Pré-Kickoff', 'Kickoff', 'Implementação', 'Homologação', 'Go Live', 'Hypercare']
const ATUALIZACOES = [
  'Reunião de alinhamento feita com o cliente. Próximos passos combinados.',
  'Configuração da conta concluída; aguardando validação do time do cliente.',
  'Treinamento dos usuários-chave agendado para a próxima semana.',
  'Homologação em andamento, dois ajustes pendentes no fluxo de aprovação.',
  'Cliente pediu para adiar a entrega; nova data em negociação.',
  'Integração testada em sandbox, sem erros.',
  'Importação de dados concluída e conferida por amostragem.',
]

const QUANTIDADE = 72
const DIA = 24 * 60 * 60 * 1000

/** Gerador pseudoaleatório pequeno e determinístico (mulberry32). */
function criarSorteio(semente: number) {
  let a = semente >>> 0
  const proximo = () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  return {
    numero: proximo,
    inteiro: (min: number, max: number) => min + Math.floor(proximo() * (max - min + 1)),
    chance: (p: number) => proximo() < p,
    item: <T>(lista: readonly T[]) => lista[Math.floor(proximo() * lista.length)],
    ponderado: (lista: [string, number][]) => {
      const total = lista.reduce((s, [, peso]) => s + peso, 0)
      let r = proximo() * total
      for (const [valor, peso] of lista) {
        r -= peso
        if (r < 0) return valor
      }
      return lista[lista.length - 1][0]
    },
  }
}

function inicioDoDia(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate())
}

function somarDias(d: Date, dias: number): Date {
  return new Date(d.getTime() + dias * DIA)
}

function iso(d: Date): string {
  const mes = String(d.getMonth() + 1).padStart(2, '0')
  const dia = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${mes}-${dia}`
}

function diasEntre(a: Date, b: Date): number {
  return Math.round((b.getTime() - a.getTime()) / DIA)
}

/** Projetos fictícios dos últimos ~2 anos, relativos a `referencia`. */
export function gerarProjetosDemo(referencia: Date = new Date()): Project[] {
  const hoje = inicioDoDia(referencia)
  const s = criarSorteio(20261)
  const valorBase: Record<string, number> = { Atlas: 180, Nimbus: 145, Orbit: 210, Pulse: 165, Vertex: 235 }
  const projetos: Project[] = []

  for (let i = 0; i < QUANTIDADE; i++) {
    const cliente = CLIENTES[i % CLIENTES.length]
    const plataforma = s.item(PLATAFORMAS)
    const tipo = s.ponderado(TIPOS)
    // Consultoria e treinamento não implantam plataforma: entram como serviço interno.
    const vendor = tipo === 'Consultoria' || tipo === 'Treinamento' ? 'Interno' : plataforma

    // Mais projetos recentes que antigos: o sorteio ao quadrado concentra perto de hoje.
    const abertura = somarDias(hoje, -Math.round(s.numero() ** 1.6 * 700))
    const kickoff = somarDias(abertura, s.inteiro(3, 18))
    const duracaoPlanejada = s.inteiro(35, 140)
    const previsaoFim = somarDias(kickoff, duracaoPlanejada)
    const atraso = s.chance(0.35) ? s.inteiro(5, 45) : 0
    const fimReal = somarDias(previsaoFim, atraso)

    let status: string
    let conclusao: Date | null = null
    if (s.chance(0.05)) {
      status = 'Cancelado'
    } else if (fimReal <= hoje) {
      status = 'Concluído'
      conclusao = fimReal
    } else if (kickoff > hoje) {
      status = 'Não iniciado'
    } else {
      status = s.ponderado([
        ['Em andamento', 14],
        ['Em Pausa', 2],
        ['Bloqueado', 1],
      ])
    }

    const ativo = status !== 'Concluído' && status !== 'Cancelado'
    const progresso = Math.min(0.99, Math.max(0, diasEntre(kickoff, hoje) / Math.max(1, diasEntre(kickoff, previsaoFim))))
    const estagio =
      status === 'Concluído'
        ? 'Concluído'
        : status === 'Não iniciado'
          ? s.item(['Boas vindas', 'Pré-Kickoff'])
          : ESTAGIOS_ATIVOS[Math.min(ESTAGIOS_ATIVOS.length - 1, 1 + Math.floor(progresso * (ESTAGIOS_ATIVOS.length - 1)))]

    let rag = ''
    if (ativo) {
      rag = previsaoFim < hoje ? 'Atrasado' : s.ponderado([['Dentro do prazo', 6], ['Em risco', 3], ['Atrasado', 1]])
    }

    const analista = s.item(ANALISTAS)
    const segundoAnalista = s.chance(0.15) ? s.item(ANALISTAS.filter((n) => n !== analista)) : null
    // Ativos têm atualização recente; encerrados, a última nota é do encerramento.
    const recuoDaNota = s.inteiro(0, ativo ? 12 : 2)
    const ultimaAtualizacao = ativo || !conclusao ? somarDias(hoje, -recuoDaNota) : somarDias(conclusao, -recuoDaNota)
    const semCobranca = s.chance(0.1)

    projetos.push({
      id: String(1001 + i),
      name: `${cliente} · ${vendor === 'Interno' ? tipo : plataforma}`,
      updatedAt: ultimaAtualizacao.toISOString(),
      lastUpdateText: s.item(ATUALIZACOES),
      lastUpdateDate: ultimaAtualizacao.toISOString(),
      lastUpdateBy: analista,
      abertura: iso(abertura),
      conclusao: conclusao ? iso(conclusao) : null,
      status,
      vendor,
      migracao: tipo === 'Migração' || s.chance(0.15) ? 'Sim' : 'Não',
      integracao: tipo === 'Integração' || s.chance(0.2) ? 'Sim' : 'Não',
      rag,
      tipo,
      valor_hora:
        conclusao && !semCobranca ? Number((valorBase[plataforma] * (0.85 + s.numero() * 0.3)).toFixed(2)) : null,
      leadtime: conclusao ? diasEntre(abertura, conclusao) : null,
      owner: segundoAnalista ? `${analista}, ${segundoAnalista}` : analista,
      gp: s.item(GERENTES),
      estagio,
      expectativa: iso(previsaoFim),
      prevFim: status === 'Cancelado' ? '' : iso(previsaoFim),
      kickoff: kickoff <= hoje || s.chance(0.5) ? iso(kickoff) : '',
      adiamentos: atraso > 0 ? s.inteiro(1, 3) : 0,
      semcob: semCobranca,
    })
  }

  return projetos
}

/** Um Go Live fictício por projeto ativo que já passou da metade do cronograma. */
export function gerarGoLivesDemo(ativos: Project[], referencia: Date = new Date()): GoLiveEvent[] {
  const hoje = inicioDoDia(referencia)
  return ativos
    .filter((p) => p.prevFim && ['Implementação', 'Homologação', 'Go Live', 'Hypercare'].includes(p.estagio))
    .map((p) => {
      const fim = new Date(`${p.prevFim}T00:00:00`)
      const recuo = 7 + (Number(p.id) % 14)
      const data = somarDias(fim, -recuo)
      return {
        tipo: 'golive' as const,
        data: iso(data),
        projeto: p.name,
        tarefa: 'Go Live',
        portfolioId: p.id,
        owner: p.owner,
        vendor: p.vendor,
        status: data < hoje ? 'Feito' : 'Planejado',
      }
    })
}
