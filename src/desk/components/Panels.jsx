import { useEffect, useState } from 'react'
import ContactRow from './ContactRow.jsx'
import Section from './Section.jsx'
import SpecTasksPanel from './SpecTasksPanel.jsx'
import DataTable from './DataTable.jsx'
import { formatDate, formatDateTime, formatMoney, parse1CDate } from '../lib/format.js'

// --- Другие задачи по клиенту ---------------------------------------------

export function ClientTasksPanel({ state, currentKey, busy, onSelect, onOpen, onRefresh }) {
  const tasks = (state && state.data) || []

  return (
    <section className="block">
      <header className="block-head">
        <h2 className="block-title">Другие задачи по клиенту</h2>
        {tasks.length > 0 && <span className="head-count">{tasks.length}</span>}
        <RefreshButton onClick={onRefresh} busy={state && state.loading} />
      </header>

      <div className="block-body block-body--list">
        <Section state={state} empty="Других задач по этому клиенту нет." onRefresh={onRefresh}>
          {tasks.map((t) => (
            <button
              key={t.key}
              className={'task-row task-pick' + (t.key === currentKey ? ' is-current' : '')}
              disabled={busy}
              onClick={() => onSelect(t.key)}
              onDoubleClick={() => t.openRef && onOpen('task', t.openRef)}
              title={t.openRef ? 'Клик — перейти к задаче, двойной клик — открыть в 1С' : undefined}
            >
              <span
                className="type-badge"
                style={{ backgroundColor: '#' + t.color + '22', color: '#' + t.color }}
              >
                {t.title}
              </span>
              <span className="task-desc">{t.desc}</span>
              <span className="task-contact">{t.contactName}</span>
            </button>
          ))}
        </Section>
      </div>

      <footer className="block-foot">
        <button className="btn btn--soft btn--wide" disabled>+ Создать задачу</button>
      </footer>
    </section>
  )
}

export function MetricsPanel() {
  return (
    <section className="block">
      <header className="block-head">
        <h2 className="block-title">Мои показатели</h2>
      </header>
      <div className="block-body">
        <p className="empty">Появятся позже.</p>
      </div>
    </section>
  )
}

// --- Вкладки клиента -------------------------------------------------------

const TABS = [
  { id: 'specTasks',  label: 'Задачи на спецов' },
  { id: 'contacts',   label: 'Контактные лица',  add: 'contact'  },
  { id: 'contracts',  label: 'Договоры',          add: 'contract' },
  { id: 'documents',  label: 'Документы',         add: 'document' },
  { id: 'requisites', label: 'Реквизиты' },
]

export function ClientTabs({
  sections,
  clientId,
  elapsedSec,
  currentUser,
  onCall,
  onOpen,
  onCreate,
  onLoad,
  onRefresh,
  onSpecOpen,
  onSpecCommand,
}) {
  const [tab, setTab] = useState('contacts')

  // Ленивая загрузка: раздел тянется при первом открытии вкладки.
  // Зависимость только от вкладки — onLoad стабилен по clientId, и
  // добавлять его сюда нельзя: эффект начнёт перезапускаться на каждое
  // изменение состояния и слать лишние запросы.
  useEffect(() => {
    onLoad(tab)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, clientId])

  const state = sections[tab]
  const current = TABS.find((t) => t.id === tab)

  return (
    <section className="block">
      <nav className="block-head tabs-nav">
        {TABS.map((t) => (
          <button
            key={t.id}
            className={'tab' + (tab === t.id ? ' is-active' : '')}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
        <span className="tabs-tools">
          {current && current.add && (
            <button
              className="btn btn--mini"
              onClick={() => onCreate(current.add)}
              title="Создать новый элемент"
            >
              + Добавить
            </button>
          )}
          <RefreshButton onClick={() => onRefresh(tab)} busy={state && state.loading} />
        </span>
      </nav>

      <div className="block-body block-body--list">
        {tab === 'contacts' && (
          <Section state={state} empty="Контактных лиц нет." onRefresh={() => onRefresh(tab)}>
            {((state && state.data) || []).map((k) => (
              <div key={k.id} onDoubleClick={() => onOpen('contact', k.id)}>
                <ContactRow
                  contact={k}
                  elapsedSec={elapsedSec}
                  onCall={onCall}
                  compact
                  clickable
                />
              </div>
            ))}
          </Section>
        )}

        {tab === 'specTasks' && (
          <SpecTasksPanel
            state={state}
            currentUser={currentUser}
            elapsedSec={elapsedSec}
            onOpen={onSpecOpen}
            onCommand={onSpecCommand}
            onRefresh={() => onRefresh(tab)}
          />
        )}

        {tab === 'contracts' && (
          <Section state={state} empty="Договоров нет." onRefresh={() => onRefresh(tab)}>
            <DataTable
              rows={(state && state.data) || []}
              defaultSort={{ id: 'endsAt', dir: -1 }}
              rowClass={(r) => (r.deleted ? 'is-deleted' : '')}
              onRowDoubleClick={(r) => onOpen('contract', r.id)}
              columns={CONTRACT_COLUMNS}
            />
          </Section>
        )}

        {tab === 'documents' && (
          <Section state={state} empty="Документов нет." onRefresh={() => onRefresh(tab)}>
            <DataTable
              rows={(state && state.data) || []}
              defaultSort={{ id: 'date', dir: -1 }}
              rowClass={(r) => (r.deleted ? 'is-deleted' : '')}
              onRowDoubleClick={(r) => onOpen('document', r.id)}
              columns={DOCUMENT_COLUMNS}
            />
          </Section>
        )}

        {tab === 'requisites' && (
          <RequisitesView state={state} onRefresh={() => onRefresh(tab)} />
        )}
      </div>
    </section>
  )
}

// --- Описание колонок ------------------------------------------------------

// Значок состояния слева, как в списке 1С: помеченный на удаление,
// расторгнутый, обычный.
function StateIcon({ row }) {
  if (row.deleted) return <span className="st st--deleted" title="Помечен на удаление">✖</span>
  if (row.terminated) return <span className="st st--term" title="Расторгнут">▬</span>
  return <span className="st st--ok" title="Действует">▬</span>
}

const CONTRACT_COLUMNS = [
  {
    id: 'state',
    label: '',
    width: '24px',
    sortable: false,
    className: 'ta-c',
    render: (r) => <StateIcon row={r} />,
  },
  { id: 'name', label: 'Наименование' },
  { id: 'org', label: 'Организация', width: '18%' },
  { id: 'number', label: '№ договора', width: '14%' },
  {
    id: 'date',
    label: 'Дата',
    width: '10%',
    value: (r) => tstamp(r.date),
    render: (r) => formatDate(r.date),
  },
  {
    id: 'startsAt',
    label: 'Начало действия',
    width: '12%',
    value: (r) => tstamp(r.startsAt),
    render: (r) => formatDate(r.startsAt),
  },
  {
    id: 'endsAt',
    label: 'Окончание действия',
    width: '13%',
    value: (r) => tstamp(r.endsAt),
    render: (r) => formatDate(r.endsAt),
  },
  {
    id: 'scan',
    label: 'Скан',
    width: '7%',
    className: 'ta-c',
    value: (r) => !!r.scan,
    render: (r) => (r.scan ? <span className="check">✔</span> : ''),
  },
]

const DOCUMENT_COLUMNS = [
  {
    id: 'state',
    label: '',
    width: '24px',
    sortable: false,
    className: 'ta-c',
    render: (r) => <StateIcon row={r} />,
  },
  { id: 'name', label: 'Наименование' },
  {
    id: 'date',
    label: 'Дата',
    width: '12%',
    value: (r) => tstamp(r.date),
    render: (r) => formatDate(r.date),
  },
  {
    id: 'sum',
    label: 'Сумма',
    width: '14%',
    align: 'right',
    render: (r) => formatMoney(r.sum),
  },
  {
    id: 'signed',
    label: 'Подписан',
    width: '12%',
    className: 'ta-c',
    value: (r) => !!r.signed,
    render: (r) =>
      r.signed ? <span className="check">✔</span> : <span className="is-warn">нет</span>,
  },
]

// Сортировать надо по времени, а не по строке "31.12.2026",
// иначе порядок будет лексикографическим.
function tstamp(s) {
  const d = parse1CDate(s)
  return d ? d.getTime() : null
}

// --- Реквизиты -------------------------------------------------------------

function RequisitesView({ state, onRefresh }) {
  if (!state || (!state.loaded && !state.loading)) return <p className="empty">Нет данных.</p>
  if (state.loading && !state.loaded) return <p className="empty">Загрузка…</p>
  const r = state.data
  if (!r) return <p className="empty">Реквизиты не заполнены.</p>

  return (
    <>
      {state.error && (
        <div className="section-error">
          {state.error}
          <button className="link" onClick={onRefresh}>Повторить</button>
        </div>
      )}
      <dl className="pane-facts">
        {Object.entries(r).map(([k, v]) => (
          <div key={k} className="req-pair">
            <dt>{k}</dt>
            <dd>{String(v)}</dd>
          </div>
        ))}
      </dl>
    </>
  )
}

// --- Мелочи ----------------------------------------------------------------

function RefreshButton({ onClick, busy }) {
  return (
    <button
      className={'icon-btn' + (busy ? ' is-busy' : '')}
      onClick={onClick}
      disabled={busy}
      title="Обновить раздел"
      aria-label="Обновить раздел"
    >
      ⟳
    </button>
  )
}

