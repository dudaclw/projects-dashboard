import { BarElement, CategoryScale, Chart as ChartJS, LinearScale, Tooltip, type Plugin, type TooltipItem } from 'chart.js'
import { Bar } from 'react-chartjs-2'
import { chartTheme } from '../lib/chartTheme'

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip)

// Porta o plugin "ltLabels" — valor branco dentro da barra se ela for alta o
// suficiente, senão valor na cor de texto do tema acima dela.
const ltLabelsPlugin: Plugin<'bar'> = {
  id: 'ltLabels',
  afterDatasetsDraw(chart) {
    const { ctx } = chart
    const { ink } = chartTheme()
    const meta = chart.getDatasetMeta(0)
    const data = chart.data.datasets[0].data as number[]
    meta.data.forEach((bar, i) => {
      const val = data[i]
      if (!val) return
      const { x, y, base } = bar as unknown as { x: number; y: number; base: number }
      const barHeight = base - y
      ctx.save()
      ctx.font = 'bold 12px Inter'
      ctx.textAlign = 'center'
      if (barHeight > 30) {
        ctx.fillStyle = '#fff'
        ctx.textBaseline = 'middle'
        ctx.fillText(String(val), x, y + barHeight / 2)
      } else {
        ctx.fillStyle = ink
        ctx.textBaseline = 'bottom'
        ctx.fillText(String(val), x, y - 4)
      }
      ctx.restore()
    })
  },
}

interface LeadTimeChartProps {
  labels: string[]
  data: number[]
  colors: string[]
}

/** Porta renderLeadTime() — legenda com um ponto colorido por vendor mesmo
 * sendo um único dataset (generateLabels customizado). */
export function LeadTimeChart({ labels, data, colors }: LeadTimeChartProps) {
  const { ink, muted, grid } = chartTheme()

  return (
    <Bar
      data={{
        labels,
        datasets: [{ label: 'Lead Time médio (dias)', data, backgroundColor: colors, borderRadius: 7, borderSkipped: false }],
      }}
      options={{
        responsive: true,
        maintainAspectRatio: false,
        layout: { padding: { top: 30 } },
        plugins: {
          legend: {
            display: true,
            position: 'bottom',
            labels: {
              generateLabels: () =>
                labels.map((l, i) => ({
                  text: l,
                  fillStyle: colors[i],
                  strokeStyle: colors[i],
                  lineWidth: 0,
                  pointStyle: 'circle' as const,
                })),
              color: ink,
              font: { family: 'Inter', size: 11 },
              padding: 14,
              usePointStyle: true,
            },
          },
          tooltip: { callbacks: { label: (c: TooltipItem<'bar'>) => ` ${c.raw} dias em média` } },
        },
        scales: {
          x: { grid: { display: false }, ticks: { font: { family: 'Inter', size: 13, weight: 600 }, color: ink } },
          y: {
            grid: { color: grid },
            ticks: { font: { family: 'Inter', size: 11 }, color: muted, callback: (v) => `${v}d` },
            beginAtZero: true,
          },
        },
      }}
      plugins={[ltLabelsPlugin]}
    />
  )
}
