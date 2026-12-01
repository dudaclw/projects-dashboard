export interface ChartTheme {
  ink: string
  muted: string
  grid: string
  /** cor do card por trás do gráfico — usada como borda entre fatias da rosca
   * e como stroke de ponto, pra continuar parecendo um "respiro" e não uma
   * borda branca destacada quando o card está escuro. */
  surface: string
}

/**
 * Cores de texto e grade dos gráficos (eixos, legendas, rótulos desenhados no
 * canvas), sensíveis a prefers-color-scheme. O Chart.js não lê variável CSS
 * diretamente nas opções, então cada componente de gráfico chama isso ao
 * montar — como eles já recriam a config a cada render, o gráfico acompanha
 * o tema do SO sem precisar de um listener de mudança em tempo real.
 */
export function chartTheme(): ChartTheme {
  const isDark = typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches
  return isDark
    ? { ink: '#E7ECF7', muted: '#93A0BC', grid: 'rgba(255,255,255,0.08)', surface: '#121B2E' }
    : { ink: '#0F172A', muted: '#64748B', grid: '#F1F5F9', surface: '#FFFFFF' }
}
