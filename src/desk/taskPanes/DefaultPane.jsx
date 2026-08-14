import { formatDateTime } from '../lib/format.js'

// Фоллбэк: тип задачи неизвестен реестру. Показываем то, что есть у любой задачи.
export default function DefaultPane({ task }) {
  return (
    <div className="pane">
      <div className="pane-desc">{task.desc || 'Без описания'}</div>
      <dl className="pane-facts">
        {task.time && (
          <>
            <dt>Срок</dt>
            <dd>{formatDateTime(task.time)}</dd>
          </>
        )}
        <dt>Создана</dt>
        <dd>{formatDateTime(task.createdAt)}</dd>
      </dl>
    </div>
  )
}
