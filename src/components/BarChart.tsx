import { BarElement, CategoryScale, Chart as ChartJS, LinearScale, Tooltip, type Plugin, type TooltipItem } from 'chart.js'
import { Bar } from 'react-chartjs-2'
import { chartTheme } from '../lib/chartTheme'

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip)

// Porta o plugin "barHorizLabels" — valor + % ao lado de cada barra horizontal.
const barHorizLabelsPlugin: Plugin<'bar'> = {
  id: 'barHorizLabels',
  afterDatasetsDraw(chart) {
    const { ctx } = chart
    const { ink } = chartTheme()
    const meta = chart.getDatasetMeta(0)
    const data = chart.data.datasets[0].data as number[]
    const total = data.reduce((a, b) => a + b, 0)

    meta.data.forEach((bar, i) => {
      const val = data[i]
      if (!val) return
      const pct = total > 0 ? ((val / total) * 100).toFixed(1) : '0'
      const { x, y } = bar as unknown as { x: number; y: number }
      ctx.save()
      ctx.font = 'bold 12px Inter'
      ctx.fillStyle = ink
      ctx.textBaseline = 'middle'
      ctx.textAlign = 'left'
      ctx.fillText(`${val}  (${pct}%)`, x + 8, y)
      ctx.restore()
    })
  },
}

interface BarChartProps {
  labels: string[]
  data: number[]
  colors: string[]
  datasetLabel: string
}

/** Porta renderBar() — barra horizontal por categoria (vendor), sem eixos
 * visíveis, com valor + % desenhado ao lado de cada barra. */
export function BarChart({ labels, data, colors, datasetLabel }: BarChartProps) {
  const total = data.reduce((a, b) => a + b, 0)
  const { ink } = chartTheme()

  return (
    <Bar
      data={{ labels, datasets: [{ label: datasetLabel, data, backgroundColor: colors, borderRadius: 6, borderSkipped: false }] }}
      options={{
        responsive: true,
        maintainAspectRatio: false,
        indexAxis: 'y',
        layout: { padding: { right: 70 } },
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (c: TooltipItem<'bar'>) => {
                const pct = total > 0 ? ((Number(c.raw) / total) * 100).toFixed(1) : '0'
                return ` ${c.raw} projetos (${pct}%)`
              },
            },
          },
        },
        scales: {
          x: { display: false },
          y: { grid: { display: false }, ticks: { font: { family: 'Inter', size: 12, weight: 500 }, color: ink } },
        },
      }}
      plugins={[barHorizLabelsPlugin]}
    />
  )
}
