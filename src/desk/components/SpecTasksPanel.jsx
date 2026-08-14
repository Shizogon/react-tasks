import { useCallback, useEffect } from 'react'
import Section from './Section.jsx'
import ContextMenu, { useContextMenu } from './ContextMenu.jsx'
import { formatReserve } from '../lib/format.js'

// Очередь задач на специалистов. Перенос ОчередьЗадач из старого стола.
//
// Поведение двойного клика взято из ОчередьЗадачВыбор (стр. 11796):
// оно зависит от того, по какой колонке кликнули, и от приоритета строки.
// Логику решает 1С — React лишь сообщает колонку, чтобы обработка могла
// повторить ту же развилку.

// Приоритеты со специальным смыслом (см. запрос ОчередьЗадач):
//  -2 завершена, ждёт обратной связи; -1 на принятии; 0 в работе.
const PRIORITY_HINT = {
  '-2': 'Получите обратную связь',
  '-1': 'На принятии',
  '0': 'В работе',
}

export default function SpecTasksPanel({
  state,
  currentUser,
  elapsedSec,
  onOpen,
  onCommand,
  onRefresh,
}) {
  const rows = (state && state.data) || []
  const ctx = useContextMenu()

  // F5 обновляет очередь, как в старом столе.
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'F5') {
        e.preventDefault()
        onRefresh()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onRefresh])

  const items = useCallback(
    (row) => [
      {
        id: 'showInQueue',
        label: 'Показать в очереди',
        // В старом столе пункт прятался при приоритете -2.
        hidden: !row || row.priority === -2,
      },
      { id: 'refresh', label: 'Обновить', hint: 'F5' },
      { separator: true },
      {
        id: 'planWeekend',
        label: 'Запланировать работу в выходные',
        disabled: !row || !row.contactId,
      },
      {
        id: 'telegram',
        label: 'Открыть телеграм',
        disabled: !row || !row.executorTelegram,
      },
      { id: 'copy', label: 'Скопировать текущие данные' },
    ],
    [],
  )

  return (
    <>
      <Section state={state} empty="Задач на специалистов нет." onRefresh={onRefresh}>
        <table className="queue">
          <tbody>
            {rows.map((r) => {
              const reserve = formatReserve(r.reserve, elapsedSec)
              const mine = r.curatorId && r.curatorId === currentUser
              return (
                <tr
                  key={r.id}
                  className={'queue-row' + (r.blocked ? ' is-blocked' : '')}
                  onContextMenu={(e) => ctx.open(e, r)}
                  onDoubleClick={() => onOpen(r, 'title')}
                >
                  {/* Колонка приоритета — по ней двойной клик ведёт
                      в форму действий, а не в карточку задачи. */}
                  <td
                    className="q-priority"
                    title={PRIORITY_HINT[String(r.priority)] || r.stage || ''}
                    onDoubleClick={(e) => {
                      e.stopPropagation()
                      onOpen(r, 'priority')
                    }}
                  >
                    {r.priority}
                  </td>

                  <td className={'q-reserve is-' + (reserve ? reserve.level : 'muted')}
                      title={reserve ? reserve.hint : ''}>
                    {reserve ? reserve.text : ''}
                  </td>

                  <td className="q-flag">
                    {r.boosted && <span className="boost" title="Бустанутая">▲</span>}
                    {r.urgent && <span className="urgent" title="Срочная">!</span>}
                  </td>

                  <td className="q-title">
                    {r.title}
                    {mine && <span className="q-mine" title="Ваша задача">•</span>}
                  </td>

                  <td className="q-author dim">{r.author}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </Section>

      <ContextMenu
        menu={ctx.menu}
        items={items(ctx.menu && ctx.menu.row)}
        onClose={ctx.close}
        onPick={(id, row) => (id === 'refresh' ? onRefresh() : onCommand(id, row))}
      />
    </>
  )
}

// Текст для буфера обмена. Собирается ровно как в старом столе:
// заголовок, клиент, исполнитель с ником, куратор с ником.
export function buildCopyText(row) {
  const lines = [row.title, row.clientName]
  if (row.executor) {
    lines.push('Исполнитель ' + row.executor + ' ' + (row.executorTelegram || ''))
  }
  lines.push('Куратор ' + (row.curator || '') + ' ' + (row.curatorTelegram || ''))
  return lines.join('\n')
}
