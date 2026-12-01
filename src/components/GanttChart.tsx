import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import { usePortfolioItems } from '../hooks/usePortfolioItems'
import {
  computeBarGeometry,
  computeGanttRows,
  computeMonthTicks,
  computeOwnerChips,
  computeGpChips,
  computeStatusChips,
  computeTimelineScale,
  computeTrackWidth,
  dateToPercent,
  firstGp,
  firstOwner,
  ganttItems,
  ganttTooltip,
  groupGanttRows,
  type ChipOption,
} from '../lib/gantt'
import { QueryState } from './QueryState'

function todayAtMidnight(): Date {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  return d
}

interface ChipGroupProps {
  chips: ChipOption[]
  current: string
  onSelect: (label: string) => void
}

function ChipGroup({ chips, current, onSelect }: ChipGroupProps) {
  return (
    <div className="chips">
      {chips.map((c) => (
        <button
          key={c.label}
          type="button"
          className={`chip${current === c.label ? ' on' : ''}`}
          onClick={() => onSelect(c.label)}
        >
          {c.short} · {c.count}
        </button>
      ))}
    </div>
  )
}

/**
 * Porta o Gantt de cronograma inteiro (toggleGantt/renderGantt de
 * Serviços_V4.html) — timeline em HTML/CSS puro, independente do filtro de
 * período do resto do dashboard (sempre mostra os projetos ativos hoje).
 */
export function GanttChart() {
  const { data: projects, isLoading, error } = usePortfolioItems()
  const [expanded, setExpanded] = useState(false)
  const [filterStatus, setFilterStatus] = useState('Todos')
  const [filterOwner, setFilterOwner] = useState('Todos')
  const [filterGp, setFilterGp] = useState('Todos')

  const scrollRef = useRef<HTMLDivElement>(null)
  const hasAutoScrolled = useRef(false)
  const today = useMemo(() => todayAtMidnight(), [])

  const allItems = useMemo(() => (projects ? ganttItems(projects) : []), [projects])

  let items = allItems
  if (filterStatus !== 'Todos') items = items.filter((p) => p.status === filterStatus)
  if (filterOwner !== 'Todos') items = items.filter((p) => firstOwner(p) === filterOwner)
  if (filterGp !== 'Todos') items = items.filter((p) => firstGp(p) === filterGp)

  const rows = useMemo(() => computeGanttRows(items), [items])
  const scale = useMemo(() => computeTimelineScale(rows, today), [rows, today])
  const ticks = useMemo(() => computeMonthTicks(scale), [scale])
  const trackWidth = computeTrackWidth(scale)
  const groups = useMemo(() => groupGanttRows(rows), [rows])
  const todayPercent = dateToPercent(scale, today)

  useEffect(() => {
    if (!expanded || hasAutoScrolled.current || !scrollRef.current || !rows.length) return
    const el = scrollRef.current
    el.scrollLeft = Math.max(0, (todayPercent / 100) * el.scrollWidth - el.clientWidth * 0.6)
    hasAutoScrolled.current = true
  }, [expanded, todayPercent, rows.length])

  const title = `Cronograma dos projetos ativos — ${items.length} projeto${items.length !== 1 ? 's' : ''}`

  return (
    <div className="trend-card">
      <div className="gantt-head">
        <div>
          <h3>{title}</h3>
          <div className="chart-sub">Início = Kickoff (ou criação, quando ausente) · Fim = Data planejada de finalização</div>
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
          <QueryState isLoading={isLoading} error={error} />

          {projects && (
            <>
              <div className="gantt-filters">
                <span className="fl">Status</span>
                <ChipGroup chips={computeStatusChips(allItems)} current={filterStatus} onSelect={setFilterStatus} />
              </div>
              <div className="gantt-filters">
                <span className="fl">Implantador</span>
                <ChipGroup chips={computeOwnerChips(allItems)} current={filterOwner} onSelect={setFilterOwner} />
              </div>
              <div className="gantt-filters">
                <span className="fl">Analista PJ</span>
                <ChipGroup chips={computeGpChips(allItems)} current={filterGp} onSelect={setFilterGp} />
              </div>

              <div className="gantt-legend">
                <span>
                  <i className="gb-d" />
                  Atrasado
                </span>
                <span>
                  <i className="gb-w" />
                  Em risco
                </span>
                <span>
                  <i className="gb-s" />
                  No prazo
                </span>
                <span>
                  <i className="gb-est" />
                  Início estimado (sem kickoff)
                </span>
                <span>
                  <i className="gb-nod" />
                  Sem data de entrega
                </span>
                <span>
                  <i className="gb-today" />
                  Hoje
                </span>
                <span>
                  <span className="ad-badge">2</span>adiamentos
                </span>
              </div>

              {items.length === 0 ? (
                <p style={{ color: 'var(--muted)', fontSize: 13, padding: 16 }}>Nenhum projeto para este filtro.</p>
              ) : (
                <div className="glayout">
                  <div className="gcol-fix">
                    <div className="grow ghrow">
                      <div />
                      <div />
                    </div>
                    {groups.map((g) => (
                      <Fragment key={g.owner}>
                        <div className="gown">
                          {g.owner} · {g.rows.length}
                        </div>
                        {g.rows.map((r) => {
                          const geo = computeBarGeometry(r, scale, today)
                          return (
                            <div className="grow gfix" key={r.project.id}>
                              <div>
                                <div className="gnm" title={r.project.name}>
                                  {r.project.name}
                                </div>
                                <div className="gsb">
                                  {r.project.status}
                                  {r.project.vendor ? ` · ${r.project.vendor}` : ''}
                                  {r.project.adiamentos > 0 && (
                                    <span className={`ad-badge${r.project.adiamentos >= 4 ? ' hi' : ''}`}>{r.project.adiamentos}</span>
                                  )}
                                </div>
                              </div>
                              <div className={`gdt${geo.overdue || r.nod ? ' ov' : ''}`}>
                                {geo.dateLabel}
                                {geo.overdue ? ' ⚠' : ''}
                              </div>
                            </div>
                          )
                        })}
                      </Fragment>
                    ))}
                  </div>

                  <div className="gscroll" ref={scrollRef}>
                    <div className="ginner" style={{ minWidth: trackWidth }}>
                      <div className="grow ghrow">
                        <div className="ghead">
                          {ticks.map((t) => (
                            <Fragment key={t.key}>
                              <span className={`ghline ${t.isYearStart ? 'ano' : 'mes'}`} style={{ left: `${t.percent}%` }} />
                              <span className={`gtick${t.isYearStart ? ' ano' : ''}`} style={{ left: `${t.percent}%` }}>
                                {t.label}
                              </span>
                            </Fragment>
                          ))}
                        </div>
                      </div>

                      {groups.map((g) => (
                        <Fragment key={g.owner}>
                          <div className="gown gown-sp">&nbsp;</div>
                          {g.rows.map((r) => {
                            const geo = computeBarGeometry(r, scale, today)
                            const tip = ganttTooltip(r, geo)
                            const cls = [
                              'gbar',
                              geo.tone,
                              r.est ? 'est' : '',
                              r.nod ? 'nod' : '',
                              geo.narrow ? 'tiny' : '',
                            ]
                              .filter(Boolean)
                              .join(' ')
                            return (
                              <div className="grow" key={r.project.id}>
                                <div className="gtk">
                                  {ticks.map((t) => (
                                    <span
                                      key={t.key}
                                      className={`ghline ${t.isYearStart ? 'ano' : 'mes'}`}
                                      style={{ left: `${t.percent}%` }}
                                    />
                                  ))}
                                  <span className="gtoday" style={{ left: `${todayPercent}%` }} />
                                  <span className={cls} style={{ left: `${geo.left}%`, width: `${geo.width}%` }} title={tip}>
                                    {geo.narrow ? '' : r.project.name}
                                  </span>
                                  {geo.narrow && (
                                    <span className="gbar-out" style={{ left: `calc(${geo.left + geo.width}% + 6px)` }} title={tip}>
                                      {r.project.name}
                                    </span>
                                  )}
                                </div>
                              </div>
                            )
                          })}
                        </Fragment>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  )
}
