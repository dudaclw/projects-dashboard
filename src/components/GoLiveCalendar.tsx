import { useMemo, useState } from 'react'
import { itemUrl } from '../config'
import { usePortfolioItems } from '../hooks/usePortfolioItems'
import { useGoLiveEvents } from '../hooks/useGoLiveEvents'
import { calClasse, daysInMonth, eventosPrevFim, firstWeekday, groupEventsByDay } from '../lib/calendar'
import { ganttItems } from '../lib/gantt'
import { QueryState } from './QueryState'

const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro']
const DIAS_SEMANA = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb']

function todayAtMidnight(): Date {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  return d
}

/**
 * Porta o Calendário de Go Live (toggleCal/renderCal de Serviços_V4.html) —
 * navegação por mês, dois tipos de evento (Go Live real e Finalização
 * prevista), busca em duas fases feita sob demanda na primeira vez que abre.
 */
export function GoLiveCalendar() {
  const { data: projects, isLoading: isLoadingProjects, error: projectsError } = usePortfolioItems()
  const [expanded, setExpanded] = useState(false)
  const [calRef, setCalRef] = useState(() => new Date())
  const [showGoLive, setShowGoLive] = useState(true)
  const [showPrev, setShowPrev] = useState(true)
  const [expandedDays, setExpandedDays] = useState<Set<string>>(new Set())
  const [progress, setProgress] = useState('')

  const ativos = useMemo(() => (projects ? ganttItems(projects) : []), [projects])
  const prevFimEvents = useMemo(() => eventosPrevFim(ativos), [ativos])
  const { data: goLiveEvents, isFetching, error } = useGoLiveEvents(ativos, expanded, setProgress)
  const golives = useMemo(() => goLiveEvents ?? [], [goLiveEvents])

  const today = useMemo(() => todayAtMidnight(), [])
  const year = calRef.getFullYear()
  const month = calRef.getMonth()

  const todos = [...(showGoLive ? golives : []), ...(showPrev ? prevFimEvents : [])]
  const porDia = groupEventsByDay(todos, year, month)
  const noMes = [...porDia.values()].reduce((a, list) => a + list.length, 0)

  const statusText = error
    ? `Falha ao buscar go-lives: ${(error as Error).message}`
    : isFetching
      ? progress
      : `${noMes} neste mês · ${golives.length} go-live(s) · ${prevFimEvents.length} previsão(ões)`

  function toggleDay(chave: string) {
    setExpandedDays((prev) => {
      const next = new Set(prev)
      if (next.has(chave)) next.delete(chave)
      else next.add(chave)
      return next
    })
  }

  const dias = daysInMonth(year, month)
  const primeiro = firstWeekday(year, month)

  return (
    <div className="trend-card">
      <div className="gantt-head">
        <div>
          <h3>Calendário de Go Live</h3>
          <div className="chart-sub">Go Live lido dos boards de projeto · Finalização prevista lida do portfólio · Só projetos ativos</div>
        </div>
        <button className={`btn-gantt${expanded ? ' open' : ''}`} type="button" onClick={() => setExpanded((v) => !v)}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="6 9 12 15 18 9" />
          </svg>
          <span>{expanded ? 'Minimizar' : 'Maximizar'}</span>
        </button>
      </div>

      {expanded && (
        <div>
          <QueryState isLoading={isLoadingProjects} error={projectsError} loadingLabel="Carregando projetos ativos…" />
          <div className="cal-nav">
            <button className="cal-btn" type="button" onClick={() => setCalRef(new Date(year, month - 1, 1))} title="Mês anterior">
              ‹
            </button>
            <div className="cal-mes">
              {MESES[month]} {year}
            </div>
            <button className="cal-btn" type="button" onClick={() => setCalRef(new Date(year, month + 1, 1))} title="Próximo mês">
              ›
            </button>
            <button className="cal-btn cal-hoje" type="button" onClick={() => setCalRef(new Date())}>
              Hoje
            </button>
            <label className="cal-chk">
              <input type="checkbox" checked={showGoLive} onChange={(e) => setShowGoLive(e.target.checked)} /> Go Live
            </label>
            <label className="cal-chk">
              <input type="checkbox" checked={showPrev} onChange={(e) => setShowPrev(e.target.checked)} /> Finalização prevista
            </label>
            <span className="cal-status">{statusText}</span>
          </div>

          <div className="cal-grid">
            {DIAS_SEMANA.map((d) => (
              <div className="cal-dow" key={d}>
                {d}
              </div>
            ))}
            {Array.from({ length: primeiro }).map((_, i) => (
              <div className="cal-day off" key={`off-${i}`} />
            ))}
            {Array.from({ length: dias }, (_, idx) => idx + 1).map((d) => {
              const dia = new Date(year, month, d)
              const ehHoje = dia.getTime() === today.getTime()
              const evs = porDia.get(d) ?? []
              const chave = `${year}-${month}-${d}`
              const aberto = expandedDays.has(chave)
              const mostrar = aberto ? evs : evs.slice(0, 2)

              return (
                <div className={`cal-day${ehHoje ? ' hoje' : ''}`} key={d}>
                  <span className="cal-num">{d}</span>
                  {mostrar.map((ev, idx) => {
                    const url = itemUrl(ev.portfolioId)
                    const tip = `${ev.projeto} · ${ev.tarefa}${ev.owner ? ' · ' + ev.owner.split(',')[0].trim() : ''}${ev.status ? ' · ' + ev.status : ''}`
                    const marca = ev.tipo === 'prev' ? '◆ ' : '● '
                    return (
                      <a
                        key={`${ev.portfolioId}-${ev.tipo}-${idx}`}
                        className={`cal-ev ${calClasse(ev, dia, today)}`}
                        href={url}
                        target="_blank"
                        rel="noopener"
                        title={tip}
                      >
                        <b>{ev.projeto}</b>
                        <span>
                          {marca}
                          {ev.tarefa}
                        </span>
                      </a>
                    )
                  })}
                  {evs.length > 2 && (
                    <button className="cal-more" type="button" onClick={() => toggleDay(chave)}>
                      {aberto ? '− recolher' : `+${evs.length - 2} mais`}
                    </button>
                  )}
                </div>
              )
            })}
          </div>

          <div className="cal-legend">
            <span>
              <i className="cl-ok" />
              Go Live concluído
            </span>
            <span>
              <i className="cl-plan" />
              Go Live planejado
            </span>
            <span>
              <i className="cl-late" />
              Go Live atrasado
            </span>
            <span>
              <i className="cl-prev" />
              Finalização prevista
            </span>
            <span>
              <i className="cl-prev-late" />
              Previsão vencida
            </span>
          </div>
        </div>
      )}
    </div>
  )
}
