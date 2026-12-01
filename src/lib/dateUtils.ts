export const MONTH_NAMES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez']

export function parseDate(s: string | null): Date | null {
  return s ? new Date(`${s}T00:00:00`) : null
}

export function lastDayOfMonth(year: number, month: number): Date {
  return new Date(year, month, 0)
}

export function monthKey(year: number, month: number): string {
  return `${year}-${String(month).padStart(2, '0')}`
}

export function monthLabel(key: string): string {
  const [y, m] = key.split('-')
  return `${MONTH_NAMES[parseInt(m, 10) - 1]}/${y.slice(2)}`
}

export function generateMonths(startKey: string, endKey: string): string[] {
  const months: string[] = []
  let [sy, sm] = startKey.split('-').map(Number)
  const [ey, em] = endKey.split('-').map(Number)
  while (sy < ey || (sy === ey && sm <= em)) {
    months.push(`${sy}-${String(sm).padStart(2, '0')}`)
    sm++
    if (sm > 12) {
      sm = 1
      sy++
    }
  }
  return months
}

export function prevMonthKey(key: string): string {
  let [y, m] = key.split('-').map(Number)
  m--
  if (m < 1) {
    m = 12
    y--
  }
  return `${y}-${String(m).padStart(2, '0')}`
}

/** Variação percentual de curr em relação a prev, arredondada a 1 casa. null se prev for 0 (sem base de comparação). */
export function percentDelta(curr: number, prev: number): number | null {
  if (prev === 0) return null
  return Number((((curr - prev) / prev) * 100).toFixed(1))
}

/**
 * Anos disponíveis pro filtro de período: os 2 anos anteriores + o atual,
 * calculados a partir de `reference` (default: hoje) — não fica preso a um
 * ano fixo como o dashboard original (que tinha [2024, 2025, 2026] hardcoded).
 */
export function availableYears(reference: Date = new Date()): number[] {
  const year = reference.getFullYear()
  return [year - 2, year - 1, year]
}
