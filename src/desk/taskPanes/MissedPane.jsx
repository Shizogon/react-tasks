import { formatDateTime, formatPhone } from '../lib/format.js'

export default function MissedPane({ task }) {
  return (
    <div className="pane">
      <div className="pane-desc">
        Звонок в {formatDateTime(task.time)}
        {task.missedCount > 1 && <span className="pane-badge">{task.missedCount} подряд</span>}
      </div>
      <dl className="pane-facts">
        <dt>Номер</dt>
        <dd>{formatPhone(task.phone) || '—'}</dd>
        {task.comment && (
          <>
            <dt>Комментарий при переводе</dt>
            <dd>{task.comment}</dd>
          </>
        )}
      </dl>
    </div>
  )
}
