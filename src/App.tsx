import { useState } from 'react'
import { AnalistaChartCard } from './components/AnalistaChartCard'
import { ChartsGridSection } from './components/ChartsGridSection'
import { ConcluidosMesCard } from './components/ConcluidosMesCard'
import { DualLineCard } from './components/DualLineCard'
import { GanttChart } from './components/GanttChart'
import { GoLiveCalendar } from './components/GoLiveCalendar'
import { GpChartCard } from './components/GpChartCard'
import { KpiGrid } from './components/KpiGrid'
import { PeriodSelector } from './components/PeriodSelector'
import { ProjectList } from './components/ProjectList'
import { RefreshButton } from './components/RefreshButton'
import { Tabs } from './components/Tabs'
import { TrendCard } from './components/TrendCard'
import { ValorHoraLeadTimeRow } from './components/ValorHoraLeadTimeRow'
import { VendorBarsRow } from './components/VendorBarsRow'
import { DATA_SOURCE } from './config'
import type { PeriodFilter } from './lib/kpis'
import './styles/dashboard.css'

function defaultPeriod(): PeriodFilter {
  const now = new Date()
  return { startMonth: 1, startYear: now.getFullYear(), endMonth: now.getMonth() + 1, endYear: now.getFullYear() }
}

function App() {
  const [period, setPeriod] = useState<PeriodFilter>(defaultPeriod)

  return (
    <div style={{ padding: 32 }}>
      <div className="header">
        <div className="header-left">
          <h1>
            Painel de <span style={{ color: 'var(--blue)' }}>Implantações</span>
          </h1>
          {DATA_SOURCE === 'demo' && <p className="subtitle">Demonstração com dados fictícios</p>}
        </div>
        <div className="controls">
          <PeriodSelector period={period} onChange={setPeriod} />
          <RefreshButton />
        </div>
      </div>

      <Tabs
        tabs={[
          {
            id: 'visao-geral',
            label: 'Visão geral',
            content: (
              <>
                <KpiGrid period={period} />
                <TrendCard period={period} />
                <ConcluidosMesCard period={period} />
                <DualLineCard period={period} />
                <VendorBarsRow period={period} />
                <ChartsGridSection period={period} />
                <GpChartCard period={period} />
                <AnalistaChartCard period={period} />
                <ValorHoraLeadTimeRow period={period} />
              </>
            ),
          },
          { id: 'cronograma', label: 'Cronograma', content: <GanttChart /> },
          { id: 'calendario', label: 'Calendário', content: <GoLiveCalendar /> },
          { id: 'projetos', label: 'Projetos', content: <ProjectList period={period} /> },
        ]}
      />
    </div>
  )
}

export default App
