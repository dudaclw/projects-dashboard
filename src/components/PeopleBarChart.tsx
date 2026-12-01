import { BarElement, CategoryScale, Chart as ChartJS, LinearScale, Tooltip, type Plugin, type TooltipItem } from 'chart.js'
import { Bar } from 'react-chartjs-2'
import { chartTheme } from '../lib/chartTheme'
import type { PersonStat } from '../lib/peopleCharts'
import { shortenName } from '../lib/peopleCharts'

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip)

// Porta o plugin "analistaLabels" — valor branco dentro da barra quando ela é
// alta o suficiente, senão valor na cor de texto do tema acima dela.
const peopleBarLabelsPlugin: Plugin<'bar'> = {
  id: 'analistaLabels',
  afterDatasetsDraw(chart) {
    const { ctx } = chart
    const { ink } = chartTheme()
    chart.data.datasets.forEach((ds, di) => {
      const data = ds.data as number[]
      const meta = chart.getDatasetMeta(di)
      if (meta.hidden) return
      meta.data.forEach((bar, i) => {
        const val = data[i]
        if (!val) return
        const { x, y, base } = bar as unknown as { x: number; y: number; base: number }
        const h = base - y
        ctx.save()
        ctx.font = 'bold 11px Inter'
        ctx.textAlign = 'center'
        if (h > 22) {
          ctx.fillStyle = '#fff'
          ctx.textBaseline = 'middle'
          ctx.fillText(String(val), x, y + h / 2)
        } else {
          ctx.fillStyle = ink
          ctx.textBaseline = 'bottom'
          ctx.fillText(String(val), x, y - 3)
        }
        ctx.restore()
      })
    })
  },
}

interface PeopleBarChartProps {
  stats: PersonStat[]
}

/** Porta renderAnalista() — reaproveitado pelos gráficos "Por gerente de
 * projetos" e "Por analista". */
export function PeopleBarChart({ stats }: PeopleBarChartProps) {
  const labels = stats.map((s) => s.name)
  const shortLabels = labels.map(shortenName)
  const concluidos = stats.map((s) => s.concluidos)
  const emAndamento = stats.map((s) => s.emAndamento)
  const { ink, muted, grid } = chartTheme()

  return (
    <Bar
      data={{
        labels: shortLabels,
        datasets: [
          { label: 'Concluídos', data: concluidos, backgroundColor: '#10B981', borderRadius: 5, borderSkipped: false, order: 2 },
          { label: 'Em andamento', data: emAndamento, backgroundColor: '#1772F4', borderRadius: 5, borderSkipped: false, order: 1 },
        ],
      }}
      options={{
        responsive: true,
        maintainAspectRatio: false,
        layout: { padding: { top: 28 } },
        plugins: {
          legend: {
            position: 'bottom',
            labels: { font: { family: 'Inter', size: 11 }, color: ink, padding: 16, usePointStyle: true },
          },
          tooltip: {
            mode: 'index',
            intersect: false,
            callbacks: {
              title: (items: TooltipItem<'bar'>[]) => labels[items[0].dataIndex],
              label: (c: TooltipItem<'bar'>) => ` ${c.dataset.label}: ${c.raw}`,
            },
          },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { font: { family: 'Inter', size: 11, weight: 500 }, color: ink, maxRotation: 30 },
          },
          y: {
            grid: { color: grid },
            ticks: { font: { family: 'Inter', size: 11 }, color: muted, precision: 0 },
            beginAtZero: true,
          },
        },
      }}
      plugins={[peopleBarLabelsPlugin]}
    />
  )
}
