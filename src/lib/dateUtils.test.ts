import { describe, expect, it } from 'vitest'
import {
  availableYears,
  generateMonths,
  lastDayOfMonth,
  monthLabel,
  parseDate,
  percentDelta,
  prevMonthKey,
} from './dateUtils'

describe('parseDate', () => {
  it('interpreta a data como horário local, não UTC', () => {
    const d = parseDate('2026-03-01')
    expect(d?.getFullYear()).toBe(2026)
    expect(d?.getMonth()).toBe(2) // março = índice 2
    expect(d?.getDate()).toBe(1)
  })

  it('retorna null para string vazia ou nula', () => {
    expect(parseDate('')).toBeNull()
    expect(parseDate(null)).toBeNull()
  })
})

describe('lastDayOfMonth', () => {
  it('acerta fevereiro em ano bissexto', () => {
    expect(lastDayOfMonth(2024, 2).getDate()).toBe(29)
  })

  it('acerta fevereiro em ano não bissexto', () => {
    expect(lastDayOfMonth(2026, 2).getDate()).toBe(28)
  })
})

describe('generateMonths', () => {
  it('gera a sequência de meses cruzando a virada de ano', () => {
    expect(generateMonths('2025-11', '2026-02')).toEqual(['2025-11', '2025-12', '2026-01', '2026-02'])
  })

  it('retorna um único mês quando início e fim coincidem', () => {
    expect(generateMonths('2026-05', '2026-05')).toEqual(['2026-05'])
  })
})

describe('prevMonthKey', () => {
  it('volta um mês dentro do mesmo ano', () => {
    expect(prevMonthKey('2026-06')).toBe('2026-05')
  })

  it('volta pro ano anterior em janeiro', () => {
    expect(prevMonthKey('2026-01')).toBe('2025-12')
  })
})

describe('monthLabel', () => {
  it('formata como mês abreviado + ano de 2 dígitos', () => {
    expect(monthLabel('2026-01')).toBe('Jan/26')
    expect(monthLabel('2025-12')).toBe('Dez/25')
  })
})

describe('percentDelta', () => {
  it('retorna null quando não há base de comparação (prev = 0)', () => {
    expect(percentDelta(5, 0)).toBeNull()
  })

  it('calcula aumento percentual corretamente', () => {
    expect(percentDelta(12, 10)).toBe(20)
  })

  it('calcula queda percentual corretamente', () => {
    expect(percentDelta(8, 10)).toBe(-20)
  })

  it('retorna 0 quando não houve variação', () => {
    expect(percentDelta(10, 10)).toBe(0)
  })
})

describe('availableYears', () => {
  it('retorna os 2 anos anteriores + o ano de referência, em ordem crescente', () => {
    expect(availableYears(new Date(2026, 7, 27))).toEqual([2024, 2025, 2026])
  })

  it('acompanha a virada de ano em vez de ficar preso a um valor fixo', () => {
    expect(availableYears(new Date(2030, 0, 1))).toEqual([2028, 2029, 2030])
  })
})
