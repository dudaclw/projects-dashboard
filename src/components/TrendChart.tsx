import {
  CategoryScale,
  Chart as ChartJS,
  Filler,
  LineElement,
  LinearScale,
  PointElement,
  Tooltip,
  type Plugin,
  type TooltipItem,
} from 'chart.js'
import { Line } from 'react-chartjs-2'
import { chartTheme } from '../lib/chartTheme'
import type { TrendPoint } from '../lib/trend'

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Filler)

// Porta o plugin "trendLabels" de Serviços_V4.html quase 1:1: valor absoluto
// acima de cada ponto, e a variação % vs. o mês anterior logo acima dele.
const trendLabelsPlugin: Plugin<'line'> = {
  id: 'trendLabels',
  afterDatasetsDraw(chart) {
    const { ctx } = chart
    const meta = chart.getDatasetMeta(0)
    const data = chart.data.datasets[0].data as number[]

    meta.data.forEach((point, i) => {
      const val = data[i]
      if (val === undefined || val === null) return

      ctx.save()
      ctx.font = 'bold 12px Inter'
      ctx.fillStyle = '#1772F4'
      ctx.textAlign = 'center'
      ctx.fillText(String(val), point.x, point.y - 12)

      if (i > 0 && data[i - 1] > 0) {
        const pct = (((val - data[i - 1]) / data[i - 1]) * 100).toFixed(1)
        const pctNum = parseFloat(pct)
        const isUp = pctNum > 0
        const isNeutral = pctNum === 0
        const symbol = isUp ? '↑' : isNeutral ? '→' : '↓'
        const color = isUp ? '#10B981' : isNeutral ? '#94A3B8' : '#EF4444'
        ctx.font = '600 10px Inter'
        ctx.fillStyle = color
        ctx.fillText(`${symbol} ${isUp ? '+' : ''}${pct}%`, point.x, point.y - 26)
      }
      ctx.restore()
    })
  },
}

interface TrendChartProps {
  points: TrendPoint[]
}

export function TrendChart({ points }: TrendChartProps) {
  const { muted, grid } = chartTheme()
  const data = {
    labels: points.map((p) => p.label),
    datasets: [
      {
        label: 'Em andamento',
        data: points.map((p) => p.value),
        borderColor: '#1772F4',
        backgroundColor: 'rgba(23,114,244,0.10)',
        borderWidth: 2.5,
        pointBackgroundColor: '#fff',
        pointBorderColor: '#1772F4',
        pointBorderWidth: 2,
        pointRadius: 5,
        pointHoverRadius: 7,
        fill: true,
        tension: 0.38,
      },
    ],
  }

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    layout: { padding: { top: 36 } },
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          label: (c: TooltipItem<'line'>) => ` ${c.raw} projetos em andamento`,
        },
      },
    },
    scales: {
      x: {
        grid: { color: grid },
        ticks: { font: { family: 'Inter', size: 11 }, color: muted },
      },
      y: {
        grid: { color: grid },
        ticks: { font: { family: 'Inter', size: 11 }, color: muted, precision: 0 },
        beginAtZero: true,
      },
    },
  }

  return <Line data={data} options={options} plugins={[trendLabelsPlugin]} />
}
