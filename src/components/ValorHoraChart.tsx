import { BarElement, CategoryScale, Chart as ChartJS, LinearScale, Tooltip, type Plugin, type TooltipItem } from 'chart.js'
import { Bar } from 'react-chartjs-2'
import { chartTheme } from '../lib/chartTheme'

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip)

function formatBRL(v: number): string {
  return `R$ ${v.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`
}

// Porta o plugin "vhLabels" — valor em R$ desenhado acima de cada barra.
const vhLabelsPlugin: Plugin<'bar'> = {
  id: 'vhLabels',
  afterDatasetsDraw(chart) {
    const { ctx } = chart
    const { ink } = chartTheme()
    const meta = chart.getDatasetMeta(0)
    const data = chart.data.datasets[0].data as number[]
    meta.data.forEach((bar, i) => {
      const val = data[i]
      if (!val) return
      const { x, y } = bar as unknown as { x: number; y: number }
      ctx.save()
      ctx.font = 'bold 12px Inter'
      ctx.fillStyle = ink
      ctx.textAlign = 'center'
      ctx.fillText(formatBRL(val), x, y - 8)
      ctx.restore()
    })
  },
}

interface ValorHoraChartProps {
  labels: string[]
  data: number[]
  colors: string[]
}

/** Porta renderValorHora(). */
export function ValorHoraChart({ labels, data, colors }: ValorHoraChartProps) {
  const { ink, muted, grid } = chartTheme()

  return (
    <Bar
      data={{
        labels,
        datasets: [{ label: 'Valor da Hora médio (R$)', data, backgroundColor: colors, borderRadius: 7, borderSkipped: false }],
      }}
      options={{
        responsive: true,
        maintainAspectRatio: false,
        layout: { padding: { top: 30 } },
        plugins: {
          legend: { display: false },
          tooltip: { callbacks: { label: (c: TooltipItem<'bar'>) => ` ${formatBRL(Number(c.raw))}` } },
        },
        scales: {
          x: { grid: { display: false }, ticks: { font: { family: 'Inter', size: 13, weight: 600 }, color: ink } },
          y: {
            grid: { color: grid },
            ticks: {
              font: { family: 'Inter', size: 11 },
              color: muted,
              callback: (v) => `R$ ${Number(v).toLocaleString('pt-BR')}`,
            },
            beginAtZero: true,
          },
        },
      }}
      plugins={[vhLabelsPlugin]}
    />
  )
}
