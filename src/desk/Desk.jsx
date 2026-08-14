import { useCallback, useState } from 'react'
import { useDesk } from './hooks/useDesk.js'
import { useClientData } from './hooks/useClientData.js'
import { useTicker } from './hooks/useTicker.js'
import TaskCard from './components/TaskCard.jsx'
import Split from './components/Split.jsx'
import { ClientTabs, ClientTasksPanel, MetricsPanel } from './components/Panels.jsx'
import { buildCopyText } from './components/SpecTasksPanel.jsx'
import { copyText } from './lib/clipboard.js'
import DevBar from './components/DevBar.jsx'
import Diagnostics, { useDiagnosticsHotkey } from './components/Diagnostics.jsx'
import { isMock } from './transport/index.js'
import './desk.css'

export default function Desk() {
  const desk = useDesk()
  const now = useTicker()
  const clientId = desk.client ? desk.client.clientId : null
  const currentKey = desk.task ? desk.task.key : null
  const { sections, load, refreshAfter } = useClientData(clientId, desk.client, currentKey)

  const [diag, setDiag] = useState(false)
  const toggleDiag = useCallback(function () { setDiag(function (v) { return !v }) }, [])
  useDiagnosticsHotkey(toggleDiag)

  const employeeNow = new Date(now + desk.employeeOffsetMs)
  const elapsedSec = Math.max(0, Math.round((now - desk.reserveBase) / 1000))

  // Открыли объект в 1С, закрыли, он изменился -> перечитываем
  // затронутые разделы. Карточка задачи при этом не трогается.
  const openElement = useCallback(
    async (kind, ref) => {
      const changed = await desk.openElement(kind, ref)
      if (changed) refreshAfter(changed)
    },
    [desk, refreshAfter],
  )

  const refreshSection = useCallback((name) => load(name, { force: true }), [load])

  // Кнопка «Добавить» на вкладке. 1С открывает форму нового элемента
  // и, если его записали, возвращает changed — тогда список перечитываем.
  const createElement = useCallback(
    async (kind) => {
      const changed = await desk.openElement('create:' + kind, clientId)
      if (changed) refreshAfter(kind)
    },
    [desk, refreshAfter, clientId],
  )

  // Двойной клик в очереди спецов. Какую форму открывать, решает 1С:
  // развилка зависит от колонки и приоритета (см. ОчередьЗадачВыбор).
  const openSpecTask = useCallback(
    async (row, column) => {
      const changed = await desk.openElement('specTask', row.id, { column, priority: row.priority })
      if (changed) refreshAfter('specTask')
    },
    [desk, refreshAfter],
  )

  // Команды контекстного меню очереди.
  const specCommand = useCallback(
    async (id, row) => {
      if (!row) return

      if (id === 'copy' || id === 'telegram') {
        // navigator.clipboard в движке 1С отсутствует — внутри copyText
        // есть запасной путь через execCommand.
        await copyText(buildCopyText(row))
        if (id === 'telegram') {
          const nick = (row.executorTelegram || '').replace('@', '')
          if (nick) window.open('https://t.me/' + nick, '_blank', 'noopener')
        }
        return
      }

      const changed = await desk.openElement(
        id === 'showInQueue' ? 'specQueue' : 'weekendPlan',
        id === 'planWeekend' ? row.contactId : row.id,
      )
      if (changed) refreshAfter('specTask')
    },
    [desk, refreshAfter],
  )

  return (
    <div className="desk-root">
      <header className="toolbar">
        <button className="btn btn--primary" disabled={desk.busy} onClick={desk.getNextTask}>
          Получить задачу
        </button>
        <span className="toolbar-hint">
          Берёт следующего контрагента. Задачи текущего — в панели справа.
        </span>
        {desk.busy && <span className="toolbar-state">Запрос…</span>}
        <button
          className="icon-btn"
          onClick={toggleDiag}
          title="Диагностика (Ctrl+Alt+D)"
        >
          ⚙
        </button>
      </header>

      {desk.error && <div className="banner banner--error">{desk.error}</div>}
      {desk.notice && (
        <div className="banner banner--notice">
          {desk.notice}
          <button className="banner-close" onClick={desk.dismissNotice}>×</button>
        </div>
      )}

      <main className="workspace">
        <Split dir="row" storageKey="main" initial={0.62} min={0.25}>
          <Split dir="col" storageKey="left" initial={0.58} min={0.2}>
            {desk.task ? (
              <TaskCard
                task={desk.task}
                contacts={sections.contacts.data}
                employeeNow={employeeNow}
                elapsedSec={elapsedSec}
                busy={desk.busy}
                onAction={desk.runAction}
                onOpen={openElement}
              />
            ) : (
              <section className="block block--center">
                <p className="empty">
                  {desk.client
                    ? 'Задача закрыта. Выберите другую по клиенту справа или возьмите нового контрагента.'
                    : 'Задач нет. Нажмите «Получить задачу».'}
                </p>
              </section>
            )}

            {desk.client ? (
              <ClientTabs
                sections={sections}
                clientId={clientId}
                elapsedSec={elapsedSec}
                currentUser={desk.currentUser}
                onCall={() => desk.runAction('call')}
                onOpen={openElement}
                onLoad={load}
                onRefresh={refreshSection}
                onCreate={createElement}
                onSpecOpen={openSpecTask}
                onSpecCommand={specCommand}
              />
            ) : (
              <section className="block block--center">
                <p className="empty">Клиент не выбран.</p>
              </section>
            )}
          </Split>

          <Split dir="col" storageKey="right" initial={0.5} min={0.2}>
            <ClientTasksPanel
              state={sections.otherTasks}
              currentKey={currentKey}
              busy={desk.busy}
              onSelect={desk.selectTask}
              onOpen={openElement}
              onRefresh={() => refreshSection('otherTasks')}
            />
            <MetricsPanel />
          </Split>
        </Split>
      </main>

      <Diagnostics open={diag} onClose={function () { setDiag(false) }} />
      {isMock() && <DevBar />}
    </div>
  )
}
