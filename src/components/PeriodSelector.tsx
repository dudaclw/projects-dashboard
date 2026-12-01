import { availableYears, MONTH_NAMES } from '../lib/dateUtils'
import type { PeriodFilter } from '../lib/kpis'

interface PeriodSelectorProps {
  period: PeriodFilter
  onChange: (period: PeriodFilter) => void
}

/** Os 4 seletores De/Até (mês/ano) do dashboard original — sem <div> própria pra
 * poder ser colocado dentro do mesmo .controls que o RefreshButton. */
export function PeriodSelector({ period, onChange }: PeriodSelectorProps) {
  const years = availableYears()

  return (
    <>
      <label>De</label>
      <select
        className="month"
        value={period.startMonth}
        onChange={(e) => onChange({ ...period, startMonth: Number(e.target.value) })}
      >
        {MONTH_NAMES.map((name, i) => (
          <option key={name} value={i + 1}>
            {name}
          </option>
        ))}
      </select>
      <select
        className="year"
        value={period.startYear}
        onChange={(e) => onChange({ ...period, startYear: Number(e.target.value) })}
      >
        {years.map((y) => (
          <option key={y} value={y}>
            {y}
          </option>
        ))}
      </select>
      <label>Até</label>
      <select
        className="month"
        value={period.endMonth}
        onChange={(e) => onChange({ ...period, endMonth: Number(e.target.value) })}
      >
        {MONTH_NAMES.map((name, i) => (
          <option key={name} value={i + 1}>
            {name}
          </option>
        ))}
      </select>
      <select
        className="year"
        value={period.endYear}
        onChange={(e) => onChange({ ...period, endYear: Number(e.target.value) })}
      >
        {years.map((y) => (
          <option key={y} value={y}>
            {y}
          </option>
        ))}
      </select>
    </>
  )
}
