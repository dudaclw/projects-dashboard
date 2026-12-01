import { describe, expect, it } from 'vitest'
import { makeProject } from './testFactories'
import {
  computeEstagioData,
  computeLeadTimeData,
  computeProdutoData,
  computeRagData,
  computeTipoData,
  computeValorHoraData,
  computeVendorBarData,
  computeVendorGroupedData,
} from './vendorCharts'

describe('computeVendorBarData', () => {
  it('conta por vendor, na ordem fixa dos 6 vendors conhecidos', () => {
    const projects = [
      makeProject({ vendor: 'Orbit' }),
      makeProject({ vendor: 'Orbit' }),
      makeProject({ vendor: 'Atlas' }),
      makeProject({ vendor: 'Vendor Desconhecido' }),
    ]
    const result = computeVendorBarData(projects)
    expect(result.labels).toEqual(['Atlas', 'Nimbus', 'Orbit', 'Pulse', 'Vertex', 'Interno'])
    expect(result.data).toEqual([1, 0, 2, 0, 0, 0])
  })
})

describe('computeProdutoData', () => {
  it('conta só os 5 vendors de produto, ignorando Interno', () => {
    const projects = [makeProject({ vendor: 'Interno' }), makeProject({ vendor: 'Orbit' })]
    const result = computeProdutoData(projects)
    expect(result.labels).toEqual(['Atlas', 'Nimbus', 'Orbit', 'Pulse', 'Vertex'])
    expect(result.data).toEqual([0, 0, 1, 0, 0])
  })
})

describe('computeEstagioData', () => {
  it('mantém a ordem definida do funil, só com estágios que existem', () => {
    const projects = [
      makeProject({ estagio: 'Go Live' }),
      makeProject({ estagio: 'Kickoff' }),
      makeProject({ estagio: 'Kickoff' }),
    ]
    const result = computeEstagioData(projects)
    expect(result.labels).toEqual(['Kickoff', 'Go Live'])
    expect(result.data).toEqual([2, 1])
  })

  it('estágio não mapeado entra no final, com cor neutra', () => {
    const projects = [makeProject({ estagio: 'Kickoff' }), makeProject({ estagio: 'Estágio Novo' })]
    const result = computeEstagioData(projects)
    expect(result.labels).toEqual(['Kickoff', 'Estágio Novo'])
    expect(result.colors[1]).toBe('#94A3B8')
  })

  it('ignora projetos sem estágio preenchido', () => {
    const result = computeEstagioData([makeProject({ estagio: '' })])
    expect(result.labels).toEqual([])
  })
})

describe('computeRagData', () => {
  it('conta pelos 3 status de RAG, na ordem fixa', () => {
    const projects = [
      makeProject({ rag: 'Atrasado' }),
      makeProject({ rag: 'Dentro do prazo' }),
      makeProject({ rag: 'Dentro do prazo' }),
    ]
    const result = computeRagData(projects)
    expect(result.labels).toEqual(['Dentro do prazo', 'Em risco', 'Atrasado'])
    expect(result.data).toEqual([2, 0, 1])
  })
})

describe('computeTipoData', () => {
  it('ordena por contagem decrescente', () => {
    const projects = [
      makeProject({ tipo: 'Suporte' }),
      makeProject({ tipo: 'Implementação' }),
      makeProject({ tipo: 'Implementação' }),
      makeProject({ tipo: 'Implementação' }),
    ]
    const result = computeTipoData(projects)
    expect(result.labels).toEqual(['Implementação', 'Suporte'])
    expect(result.data).toEqual([3, 1])
  })

  it('não estoura a paleta de cores quando há mais tipos do que cores definidas', () => {
    const tipos = Array.from({ length: 10 }, (_, i) => makeProject({ tipo: `Tipo ${i}` }))
    const result = computeTipoData(tipos)
    expect(result.colors.length).toBe(result.labels.length)
  })
})

describe('computeVendorGroupedData', () => {
  it('deriva os vendors dos próprios dados, ordenados pelo total combinado desc', () => {
    const emAndamento = [makeProject({ vendor: 'Orbit' }), makeProject({ vendor: 'Orbit' })]
    const concluidos = [makeProject({ vendor: 'Pulse' }), makeProject({ vendor: 'Pulse' }), makeProject({ vendor: 'Pulse' })]
    const result = computeVendorGroupedData(emAndamento, concluidos)
    expect(result.labels).toEqual(['Pulse', 'Orbit'])
    expect(result.seriesA).toEqual([0, 2])
    expect(result.seriesB).toEqual([3, 0])
  })

  it('agrupa projetos sem vendor sob "Sem vendor" em vez de descartar', () => {
    const result = computeVendorGroupedData([makeProject({ vendor: '' })], [])
    expect(result.labels).toEqual(['Sem vendor'])
    expect(result.seriesA).toEqual([1])
  })

  it('não inclui vendor que só aparece na lista fixa de outros gráficos mas não tem dado aqui', () => {
    const result = computeVendorGroupedData([], [])
    expect(result.labels).toEqual([])
  })
})

describe('computeValorHoraData', () => {
  it('calcula a média por vendor, só com valor > 0', () => {
    const concluidos = [
      makeProject({ vendor: 'Orbit', valor_hora: 100 }),
      makeProject({ vendor: 'Orbit', valor_hora: 200 }),
      makeProject({ vendor: 'Pulse', valor_hora: 0 }),
    ]
    const result = computeValorHoraData(concluidos)
    expect(result.labels).toEqual(['Orbit'])
    expect(result.data).toEqual([150])
  })

  it('omite vendor sem nenhum valor válido, em vez de mostrar barra zerada', () => {
    const result = computeValorHoraData([makeProject({ vendor: 'Orbit', valor_hora: null })])
    expect(result.labels).toEqual([])
  })
})

describe('computeLeadTimeData', () => {
  it('calcula a média de leadtime por vendor', () => {
    const concluidos = [makeProject({ vendor: 'Atlas', leadtime: 10 }), makeProject({ vendor: 'Atlas', leadtime: 20 })]
    const result = computeLeadTimeData(concluidos)
    expect(result.labels).toEqual(['Atlas'])
    expect(result.data).toEqual([15])
  })

  it('aceita leadtime zero como válido (diferente do valor da hora)', () => {
    const result = computeLeadTimeData([makeProject({ vendor: 'Atlas', leadtime: 0 })])
    expect(result.labels).toEqual(['Atlas'])
    expect(result.data).toEqual([0])
  })

  it('omite vendor sem leadtime calculado', () => {
    const result = computeLeadTimeData([makeProject({ vendor: 'Atlas', leadtime: null })])
    expect(result.labels).toEqual([])
  })
})
