import { paneFor } from '../taskPanes/registry.js'
import ContactRow from './ContactRow.jsx'
import { clientLocalTime, formatClock, formatReserve } from '../lib/format.js'

const ACTION_LABELS = {
  done: 'Сдать задачу',
  postpone: 'Отложить',
  noanswer: 'Не дозвонился',
  call: 'Позвонить',
  openTask: 'Открыть задачу',
  openClient: 'Открыть клиента',
  present: 'Подарок',
}

// Кнопки, которые закрывают задачу, отделены от прочих визуально —
// куратор должен видеть разницу между «сдал» и «посмотрел».
const CLOSING = new Set(['done', 'postpone', 'noanswer', 'present'])

export default function TaskCard({ task, contacts, employeeNow, elapsedSec, busy, onAction, onOpen }) {
  const Pane = paneFor(task.type)
  const localTime = clientLocalTime(employeeNow, task.clientTzOffset)
  const reserve = formatReserve(task.reserve, elapsedSec)
  const contact = (contacts || []).find((k) => k.id === task.contactId)

  return (
    <section className="block">
      <header className="block-head card-head">
        <span
          className="type-badge"
          style={{ backgroundColor: '#' + (task.color || '999') + '22', color: '#' + (task.color || '333') }}
        >
          {task.title}
        </span>
        <span className="head-meta">Местное время {formatClock(localTime)}</span>
        {reserve && (
          <span className={'head-meta head-reserve is-' + reserve.level} title={reserve.hint}>
            Запас {reserve.text}
          </span>
        )}
        <span className="head-type" title="Тип задачи в 1С">{task.type}</span>
      </header>

      <div className="block-body">
        <h1 className="client-name">{task.clientName}</h1>

        {contact ? (
          <div onDoubleClick={() => onOpen('contact', contact.id)}>
            <ContactRow
              contact={contact}
              elapsedSec={elapsedSec}
              onCall={() => onAction('call')}
              clickable
            />
          </div>
        ) : (
          <div className="contact contact--none">Контактное лицо не определено</div>
        )}

        <Pane task={task} onOpen={onOpen} />
      </div>

      <footer className="block-foot actions">
        {(task.actions || []).map((a) => (
          <button
            key={a}
            className={'btn ' + (CLOSING.has(a) ? 'btn--closing' : 'btn--soft')}
            disabled={busy}
            onClick={() => onAction(a)}
          >
            {ACTION_LABELS[a] || a}
          </button>
        ))}
      </footer>
    </section>
  )
}
