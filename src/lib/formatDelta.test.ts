import { describe, expect, it } from 'vitest'
import { formatDelta } from './formatDelta'

describe('formatDelta', () => {
  it('sem base de comparação: só um traço, sem seta', () => {
    expect(formatDelta(null)).toEqual({ tone: 'same', arrow: null, text: '—' })
  })

  it('variação positiva: seta pra cima, tom "up", sinal de +', () => {
    expect(formatDelta(12.5)).toEqual({ tone: 'up', arrow: '↑', text: '+12.5% vs mês ant.' })
  })

  it('variação negativa: seta pra baixo, tom "down", sem sinal duplicado', () => {
    expect(formatDelta(-8)).toEqual({ tone: 'down', arrow: '↓', text: '-8% vs mês ant.' })
  })

  it('sem variação (zero): seta neutra, tom "same", texto "Sem variação"', () => {
    expect(formatDelta(0)).toEqual({ tone: 'same', arrow: '→', text: 'Sem variação' })
  })
})
