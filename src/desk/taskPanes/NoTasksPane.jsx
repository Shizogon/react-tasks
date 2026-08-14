import { formatDateTime } from '../lib/format.js'

export default function NoTasksPane({ task }) {
  const p = task.pane || {}
  return (
    <div className="pane">
      <div className="pane-desc">{task.desc}</div>
      <dl className="pane-facts">
        {p.lastContact && (<><dt>Последний контакт</dt><dd>{formatDateTime(p.lastContact)}</dd></>)}
        {p.daysSilent != null && (<><dt>Дней тишины</dt><dd>{p.daysSilent}</dd></>)}
      </dl>
    </div>
  )
}
