export type DeltaTone = 'up' | 'down' | 'same'

export interface DeltaDisplay {
  tone: DeltaTone
  arrow: '↑' | '↓' | '→' | null
  text: string
}

/**
 * Formata o deltaPct de um KpiValue pro mesmo texto/seta/cor do dashboard
 * original (renderDelta em Serviços_V4.html): null vira só um traço, positivo
 * vira seta pra cima em verde, negativo seta pra baixo em vermelho, zero uma
 * seta neutra com "Sem variação".
 */
export function formatDelta(deltaPct: number | null): DeltaDisplay {
  if (deltaPct === null) {
    return { tone: 'same', arrow: null, text: '—' }
  }
  if (deltaPct > 0) {
    return { tone: 'up', arrow: '↑', text: `+${deltaPct}% vs mês ant.` }
  }
  if (deltaPct < 0) {
    return { tone: 'down', arrow: '↓', text: `${deltaPct}% vs mês ant.` }
  }
  return { tone: 'same', arrow: '→', text: 'Sem variação' }
}
