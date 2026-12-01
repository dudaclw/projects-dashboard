import { usePortfolioItems } from '../hooks/usePortfolioItems'
import type { PeriodFilter } from '../lib/kpis'
import { filterProjectsForPeriod } from '../lib/periodFilters'
import {
  computeEstagioData,
  computeProdutoData,
  computeRagData,
  computeTipoData,
  computeVendorGroupedData,
} from '../lib/vendorCharts'
import { ChartCard } from './ChartCard'
import { DoughnutChart } from './DoughnutChart'
import { GroupedBarChart } from './GroupedBarChart'
import { QueryState } from './QueryState'

interface ChartsGridSectionProps {
  period: PeriodFilter
}

/**
 * Porta as fileiras "CHARTS ROW 2" (Em andamento & concluídos por produto +
 * Produto + Estágio) e "CHARTS ROW 3" (Tipo de serviço + RAG) do original —
 * o grid de gráficos menores, entre a linha dupla e os gráficos por analista.
 */
export function ChartsGridSection({ period }: ChartsGridSectionProps) {
  const { data: projects, isLoading, error } = usePortfolioItems()

  if (isLoading || error) return <QueryState isLoading={isLoading} error={error} />
  if (!projects) return null

  const { abertos, concluidos, emAndamento } = filterProjectsForPeriod(projects, period)
  const vendorGrouped = computeVendorGroupedData(emAndamento, concluidos)
  const produto = computeProdutoData(abertos)
  const estagio = computeEstagioData(abertos)
  const tipo = computeTipoData(abertos)
  const rag = computeRagData(emAndamento)

  return (
    <>
      <div className="charts-row" style={{ gridTemplateColumns: '1.2fr 1fr 1fr' }}>
        <ChartCard
          variant="chart"
          title="Em andamento & concluídos — por produto"
          subtitle="Em andamento = ativos hoje · Concluídos = no período selecionado"
          height={260}
        >
          <GroupedBarChart
            labels={vendorGrouped.labels}
            seriesA={vendorGrouped.seriesA}
            seriesB={vendorGrouped.seriesB}
            labelA="Em andamento"
            labelB="Concluídos"
            colorA="#1772F4"
            colorB="#10B981"
          />
        </ChartCard>
        <ChartCard variant="chart" title="Projetos por produto" subtitle="Abertos no período" height={260}>
          <DoughnutChart {...produto} legendPosition="right" legendStyle="percent" />
        </ChartCard>
        <ChartCard variant="chart" title="Projetos por estágio" subtitle="Abertos no período" height={260}>
          <DoughnutChart {...estagio} legendPosition="right" legendStyle="percent" />
        </ChartCard>
      </div>
      <div className="charts-row" style={{ gridTemplateColumns: '1fr 1fr' }}>
        <ChartCard variant="chart" title="Tipo de serviço" subtitle="Projetos abertos no período" height={220}>
          <DoughnutChart {...tipo} legendPosition="bottom" legendStyle="count" />
        </ChartCard>
        <ChartCard variant="chart" title="RAG — Carteira atual" subtitle="Projetos em andamento hoje" height={220}>
          <DoughnutChart {...rag} legendPosition="right" legendStyle="percent" />
        </ChartCard>
      </div>
    </>
  )
}
