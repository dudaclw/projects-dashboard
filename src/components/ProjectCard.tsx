import type { Project } from '../types/project'
import { itemUrl } from '../config'
import { daysSince, diasEmAberto, formatDateDisplay, fmtDateFull, initials, ragBarClass, ragInfo, timeAgo } from '../lib/projectCard'

interface DateValueProps {
  text: string
  missing: boolean
}

function DateValue({ text, missing }: DateValueProps) {
  return <span className={`date-val${missing ? ' missing' : ''}`}>{text}</span>
}

interface ProjectCardProps {
  project: Project
}

/** Porta buildCard() de Serviços_V4.html — em React, texto/atributos já saem
 * escapados automaticamente, então não precisa do esc() manual do original. */
export function ProjectCard({ project: p }: ProjectCardProps) {
  const analista = p.owner ? p.owner.split(',')[0].trim() : ''
  const gp = p.gp ? p.gp.split(',')[0].trim() : ''
  const ref = p.lastUpdateDate || p.updatedAt
  const days = ref ? daysSince(ref) : null
  const isStale = days === null || days >= 4
  const rag = ragInfo(p.rag)

  return (
    <div className="pcard">
      <div className={`pcard-topbar ${ragBarClass(p.rag)}`} />
      <div className="pcard-header">
        <div className="pcard-header-top">
          <div className="pcard-name">{p.name || '—'}</div>
          <div className="upd-wrap">
            {days === null && (
              <span className="stale-icon" title="Sem registro de atualização">
                ⚠
              </span>
            )}
            {days !== null && days >= 4 && (
              <span className="stale-icon" title={`Sem atualização há ${days} dias`}>
                ⚠
              </span>
            )}
            <span className={`upd-time${isStale ? ' stale' : ''}`}>{timeAgo(ref)}</span>
            <a
              className="info-btn"
              href={itemUrl(p.id)}
              target="_blank"
              rel="noopener"
              title="Abrir no monday"
            >
              i
              <div className="info-tip">
                <div style={{ fontWeight: 600, marginBottom: 5 }}>Última atualização · {timeAgo(ref)}</div>
                <div style={{ opacity: 0.75, fontSize: 10, marginBottom: p.lastUpdateText ? 8 : 0 }}>
                  {fmtDateFull(ref)}
                  {p.lastUpdateBy ? ` · ${p.lastUpdateBy}` : ''}
                </div>
                {p.lastUpdateText && (
                  <div className="tip-text">
                    {p.lastUpdateText.slice(0, 300)}
                    {p.lastUpdateText.length > 300 ? '…' : ''}
                  </div>
                )}
                <div className="tip-link">Clique para abrir no monday →</div>
              </div>
            </a>
          </div>
        </div>
        <div className="pcard-meta">
          <span className={`rag-badge ${rag.cls}`}>{rag.text}</span>
          <span>{p.vendor || '—'}</span>
          {p.estagio && <span className="estagio-tag">{p.estagio}</span>}
        </div>
      </div>
      <div className="pcard-body">
        <div className="pfield">
          <label>Abertura</label>
          <DateValue {...formatDateDisplay(p.abertura)} />
        </div>
        {p.conclusao ? (
          <div className="pfield">
            <label>Conclusão</label>
            <DateValue {...formatDateDisplay(p.conclusao)} />
          </div>
        ) : (
          <div className="pfield">
            <label>Dias em aberto</label>
            <span>{diasEmAberto(p.abertura)}</span>
          </div>
        )}
        <div className="pfield">
          <label>Expectativa</label>
          <DateValue {...formatDateDisplay(p.expectativa)} />
        </div>
        <div className="pfield">
          <label>Prev. finalização</label>
          <DateValue {...formatDateDisplay(p.prevFim)} />
        </div>
      </div>
      <div className="pcard-footer">
        {analista && (
          <div className="avatar-circle av-blue" title={analista}>
            {initials(analista)}
          </div>
        )}
        {gp && (
          <div className="avatar-circle av-purple" title={gp}>
            {initials(gp)}
          </div>
        )}
        <span className="foot-names">{[analista, gp].filter(Boolean).join(' · ') || '—'}</span>
      </div>
    </div>
  )
}
