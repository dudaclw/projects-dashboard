import { CategoryScale, Chart as ChartJS, LineElement, LinearScale, PointElement, Tooltip, type Plugin, type TooltipItem } from 'chart.js'
import { Line } from 'react-chartjs-2'
import { chartTheme } from '../lib/chartTheme'

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip)

// Porta o plugin "dualLineLabels" — valor absoluto acima de cada ponto, nas
// cores das duas séries (Novos em azul, Concluídos em verde).
const dualLineLabelsPlugin: Plugin<'line'> = {
  id: 'dualLineLabels',
  afterDatasetsDraw(chart) {
    const { ctx } = chart
    const colors = ['#1772F4', '#10B981']
    chart.data.datasets.forEach((ds, di) => {
      const data = ds.data as number[]
      const meta = chart.getDatasetMeta(di)
      meta.data.forEach((point, i) => {
        const val = data[i]
        if (val === undefined || val === null) return
        const { x, y } = point as unknown as { x: number; y: number }
        ctx.save()
        ctx.font = 'bold 12px Inter'
        ctx.fillStyle = colors[di]
        ctx.textAlign = 'center'
        ctx.fillText(String(val), x, y - 12)
        ctx.restore()
      })
    })
  },
}

interface DualLineChartProps {
  labels: string[]
  novos: number[]
  concluidos: number[]
}

/** Porta renderDualLine() — duas linhas (Projetos novos / Concluídos) com
 * tooltip mostrando a variação % vs. o mês anterior de cada série. */
export function DualLineChart({ labels, novos, concluidos }: DualLineChartProps) {
  const series = [novos, concluidos]
  const { ink, muted, grid } = chartTheme()

  return (
    <Line
      data={{
        labels,
        datasets: [
          {
            label: 'Projetos novos',
            data: novos,
            borderColor: '#1772F4',
            backgroundColor: 'transparent',
            borderWidth: 2.5,
            pointBackgroundColor: '#fff',
            pointBorderColor: '#1772F4',
            pointBorderWidth: 2,
            pointRadius: 5,
            pointHoverRadius: 7,
            tension: 0.35,
            fill: false,
          },
          {
            label: 'Concluídos',
            data: concluidos,
            borderColor: '#10B981',
            backgroundColor: 'transparent',
            borderWidth: 2.5,
            pointBackgroundColor: '#fff',
            pointBorderColor: '#10B981',
            pointBorderWidth: 2,
            pointRadius: 5,
            pointHoverRadius: 7,
            tension: 0.35,
            fill: false,
          },
        ],
      }}
      options={{
        responsive: true,
        maintainAspectRatio: false,
        layout: { padding: { top: 38 } },
        plugins: {
          legend: {
            position: 'bottom',
            labels: { font: { family: 'Inter', size: 11 }, color: ink, padding: 14, usePointStyle: true, pointStyle: 'circle' },
          },
          tooltip: {
            mode: 'index',
            intersect: false,
            callbacks: {
              label: (c: TooltipItem<'line'>) => {
                const i = c.dataIndex
                const arr = series[c.datasetIndex]
                const val = arr[i]
                const prev = i > 0 ? arr[i - 1] : null
                const pctStr =
                  prev !== null && prev > 0
                    ? ` (${((val - prev) / prev) * 100 > 0 ? '+' : ''}${(((val - prev) / prev) * 100).toFixed(1)}%)`
                    : ''
                return ` ${c.dataset.label}: ${val}${pctStr}`
              },
            },
          },
        },
        scales: {
          x: { grid: { color: grid }, ticks: { font: { family: 'Inter', size: 11 }, color: muted } },
          y: {
            grid: { color: grid },
            ticks: { font: { family: 'Inter', size: 11 }, color: muted, precision: 0 },
            beginAtZero: true,
          },
        },
      }}
      plugins={[dualLineLabelsPlugin]}
    />
  )
}
