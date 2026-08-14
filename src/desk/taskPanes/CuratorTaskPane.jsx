import { formatDateTime } from '../lib/format.js'

export default function CuratorTaskPane({ task }) {
  const p = task.pane || {}
  return (
    <div className="pane">
      <div className="pane-desc">{task.desc}</div>
      <dl className="pane-facts">
        {p.stage && (<><dt>Этап</dt><dd>{p.stage}</dd></>)}
        {p.author && (<><dt>Поставил</dt><dd>{p.author}</dd></>)}
        {p.deadline && (<><dt>Срок</dt><dd>{formatDateTime(p.deadline)}</dd></>)}
      </dl>
    </div>
  )
}
