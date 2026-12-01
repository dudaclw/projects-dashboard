import { BarElement, CategoryScale, Chart as ChartJS, LinearScale, Tooltip, type Plugin, type TooltipItem } from 'chart.js'
import { Bar } from 'react-chartjs-2'
import { chartTheme } from '../lib/chartTheme'

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip)

// Porta o plugin "vendorBarLabels" — valor + % (do total da própria série)
// acima de cada barra.
const vendorBarLabelsPlugin: Plugin<'bar'> = {
  id: 'vendorBarLabels',
  afterDatasetsDraw(chart) {
    const { ctx } = chart
    const { ink, muted } = chartTheme()
    chart.data.datasets.forEach((ds, di) => {
      const data = ds.data as number[]
      const total = data.reduce((a, b) => a + b, 0)
      const meta = chart.getDatasetMeta(di)
      if (meta.hidden) return
      meta.data.forEach((bar, i) => {
        const val = data[i]
        if (!val) return
        const pct = total > 0 ? ((val / total) * 100).toFixed(0) : '0'
        const { x, y } = bar as unknown as { x: number; y: number }
        ctx.save()
        ctx.font = 'bold 11px Inter'
        ctx.fillStyle = ink
        ctx.textAlign = 'center'
        ctx.fillText(String(val), x, y - 14)
        ctx.font = '500 10px Inter'
        ctx.fillStyle = muted
        ctx.fillText(`${pct}%`, x, y - 3)
        ctx.restore()
      })
    })
  },
}

interface GroupedBarChartProps {
  labels: string[]
  seriesA: number[]
  seriesB: number[]
  labelA: string
  labelB: string
  colorA: string
  colorB: string
}

/** Porta renderVendorGrouped() — duas barras lado a lado por categoria, com
 * % calculado sobre o total da própria série (não do par de barras). */
export function GroupedBarChart({ labels, seriesA, seriesB, labelA, labelB, colorA, colorB }: GroupedBarChartProps) {
  const { ink, muted, grid } = chartTheme()

  return (
    <Bar
      data={{
        labels,
        datasets: [
          { label: labelA, data: seriesA, backgroundColor: colorA, borderRadius: 5, borderSkipped: false },
          { label: labelB, data: seriesB, backgroundColor: colorB, borderRadius: 5, borderSkipped: false },
        ],
      }}
      options={{
        responsive: true,
        maintainAspectRatio: false,
        layout: { padding: { top: 28 } },
        plugins: {
          legend: {
            position: 'bottom',
            labels: { font: { family: 'Inter', size: 11 }, color: ink, padding: 14, usePointStyle: true, pointStyle: 'circle' },
          },
          tooltip: {
            mode: 'index',
            intersect: false,
            callbacks: {
              label: (c: TooltipItem<'bar'>) => {
                const arr = c.datasetIndex === 0 ? seriesA : seriesB
                const tot = arr.reduce((a, b) => a + b, 0)
                const pct = tot > 0 ? ((Number(c.raw) / tot) * 100).toFixed(1) : '0'
                return ` ${c.dataset.label}: ${c.raw} (${pct}%)`
              },
            },
          },
        },
        scales: {
          x: { grid: { display: false }, ticks: { font: { family: 'Inter', size: 12, weight: 500 }, color: ink } },
          y: {
            grid: { color: grid },
            ticks: { font: { family: 'Inter', size: 11 }, color: muted, precision: 0 },
            beginAtZero: true,
          },
        },
      }}
      plugins={[vendorBarLabelsPlugin]}
    />
  )
}
