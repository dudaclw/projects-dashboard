import { ArcElement, Chart as ChartJS, Tooltip, type Plugin, type TooltipItem } from 'chart.js'
import { Doughnut } from 'react-chartjs-2'
import { chartTheme } from '../lib/chartTheme'

ChartJS.register(ArcElement, Tooltip)

function sum(data: number[]): number {
  return data.reduce((a, b) => a + b, 0)
}

// Porta "centerTextSide" — usa o centro do próprio arco (meta.data[0]), que o
// Chart.js já ajusta pra sobrar espaço quando a legenda é lateral.
const centerTextSidePlugin: Plugin<'doughnut'> = {
  id: 'centerTextSide',
  afterDraw(chart) {
    const { ctx } = chart
    const { ink, muted } = chartTheme()
    const meta = chart.getDatasetMeta(0)
    if (!meta.data.length) return
    const total = sum(chart.data.datasets[0].data as number[])
    const { x, y } = meta.data[0] as unknown as { x: number; y: number }
    ctx.save()
    ctx.font = 'bold 20px Inter'
    ctx.fillStyle = ink
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(String(total), x, y - 6)
    ctx.font = '500 10px Inter'
    ctx.fillStyle = muted
    ctx.fillText('total', x, y + 12)
    ctx.restore()
  },
}

// Porta "centerText" — usa o centro geométrico da área do gráfico, correto
// quando a legenda fica embaixo (o arco ocupa a largura inteira).
const centerTextPlugin: Plugin<'doughnut'> = {
  id: 'centerText',
  afterDraw(chart) {
    const { ctx, chartArea } = chart
    const { ink, muted } = chartTheme()
    const total = sum(chart.data.datasets[0].data as number[])
    const cx = (chartArea.left + chartArea.right) / 2
    const cy = (chartArea.top + chartArea.bottom) / 2
    ctx.save()
    ctx.font = 'bold 22px Inter'
    ctx.fillStyle = ink
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(String(total), cx, cy - 6)
    ctx.font = '500 10px Inter'
    ctx.fillStyle = muted
    ctx.fillText('total', cx, cy + 12)
    ctx.restore()
  },
}

interface DoughnutChartProps {
  labels: string[]
  data: number[]
  colors: string[]
  /** 'right' = legenda lateral (Produto/Estágio/RAG). 'bottom' = legenda
   * embaixo (Tipo de serviço). */
  legendPosition: 'right' | 'bottom'
  /** 'percent' = legenda mostra "Label: X%" (renderDoughnutSide).
   * 'count' = legenda mostra "Label: N" direto no texto (renderDoughnut). */
  legendStyle: 'percent' | 'count'
}

/** Porta renderDoughnutSide()/renderDoughnut() — as duas variantes de rosca
 * do dashboard original, unificadas num componente configurável. */
export function DoughnutChart({ labels, data, colors, legendPosition, legendStyle }: DoughnutChartProps) {
  const total = sum(data)
  const chartLabels = legendStyle === 'count' ? labels.map((l, i) => `${l}: ${data[i]}`) : labels
  const { ink, surface } = chartTheme()

  return (
    <Doughnut
      data={{
        labels: chartLabels,
        datasets: [{ data, backgroundColor: colors, borderWidth: 2.5, borderColor: surface, hoverOffset: 8 }],
      }}
      options={{
        responsive: true,
        maintainAspectRatio: false,
        cutout: legendPosition === 'right' ? '62%' : '60%',
        plugins: {
          legend: {
            position: legendPosition,
            labels: {
              font: { family: 'Inter', size: 11 },
              color: ink,
              padding: legendPosition === 'right' ? 12 : 10,
              usePointStyle: true,
              pointStyle: 'circle',
              ...(legendPosition === 'right' ? { boxWidth: 10, boxHeight: 10 } : {}),
              ...(legendStyle === 'percent'
                ? {
                    generateLabels: () =>
                      labels.map((l, i) => {
                        const pct = total > 0 ? ((data[i] / total) * 100).toFixed(1) : '0'
                        return {
                          text: `${l}: ${pct}%`,
                          fillStyle: colors[i],
                          strokeStyle: colors[i],
                          lineWidth: 0,
                          pointStyle: 'circle' as const,
                          hidden: false,
                          index: i,
                        }
                      }),
                  }
                : {}),
            },
          },
          tooltip: {
            callbacks: {
              label: (c: TooltipItem<'doughnut'>) => {
                const pct = total > 0 ? ((Number(c.raw) / total) * 100).toFixed(1) : '0'
                return ` ${labels[c.dataIndex]}: ${c.raw} (${pct}%)`
              },
            },
          },
        },
      }}
      plugins={[legendPosition === 'right' ? centerTextSidePlugin : centerTextPlugin]}
    />
  )
}
