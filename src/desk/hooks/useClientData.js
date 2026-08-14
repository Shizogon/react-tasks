import { useCallback, useRef, useState } from 'react'
import { call } from '../transport/index.js'

// Данные по контрагенту, разложенные по разделам. Каждый раздел живёт
// своей жизнью: грузится лениво при первом открытии вкладки и обновляется
// отдельно, не трогая остальные и не трогая карточку задачи.
//
// Зачем так: строки в списках ссылаются на объекты 1С. Куратор открывает
// контактное лицо, правит его, закрывает — стол обязан показать правку,
// но перезапрашивать при этом задачу и сбрасывать таймер запаса не должен.

const SECTIONS = {
  contacts:   { event: 'GetContacts',    field: 'contacts'   },
  otherTasks: { event: 'GetClientTasks', field: 'otherTasks' },
  specTasks:  { event: 'GetSpecTasks',   field: 'specTasks'  },
  contracts:  { event: 'GetContracts',   field: 'contracts'  },
  documents:  { event: 'GetDocuments',   field: 'documents'  },
  requisites: { event: 'GetRequisites',  field: 'requisites' },
}

// Что перечитать после закрытия формы объекта в 1С.
// Правка КЛ меняет и список контактов, и подписи в задачах.
const AFFECTED = {
  contact:  ['contacts', 'otherTasks'],
  task:     ['otherTasks'],
  specTask: ['specTasks'],
  contract: ['contracts', 'documents'],
  document: ['documents'],
  client:   ['requisites', 'contacts'],
}

const emptyState = () => ({ data: null, loading: false, error: null, loaded: false })

// Разделы, приехавшие вместе с задачей, считаются загруженными.
function seed(bundle) {
  const s = {}
  for (const name of Object.keys(SECTIONS)) {
    const field = SECTIONS[name].field
    const has = bundle && bundle[field] !== undefined
    s[name] = has
      ? { data: bundle[field], loading: false, error: null, loaded: true }
      : emptyState()
  }
  return s
}

export function useClientData(clientId, bundle, excludeKey) {
  const [sections, setSections] = useState(() => seed(bundle))

  // Посев выполняется в рендере, а не в эффекте. Эффекты дочерних
  // компонентов срабатывают раньше родительских: вкладка успевала
  // запросить контакты до того, как приезжал пакет задачи, и они
  // грузились дважды.
  const seededRef = useRef(bundle)
  if (seededRef.current !== bundle) {
    seededRef.current = bundle
    // eslint-disable-next-line react-hooks/rules-of-hooks
    setSections(seed(bundle))
  }

  // Зеркало состояния в ref: load() не должен зависеть от sections,
  // иначе он пересоздаётся на каждое изменение и перезапускает эффекты.
  const sectionsRef = useRef(sections)
  sectionsRef.current = sections

  const inflight = useRef({})

  const excludeRef = useRef(excludeKey)
  excludeRef.current = excludeKey

  const update = useCallback((name, patch) => {
    setSections((s) => ({ ...s, [name]: { ...s[name], ...patch } }))
  }, [])

  const load = useCallback(
    async (name, { force = false } = {}) => {
      const cfg = SECTIONS[name]
      if (!cfg || !clientId) return
      if (inflight.current[name]) return

      const cur = sectionsRef.current[name]
      if (!force && cur && cur.loaded) return

      inflight.current[name] = true
      update(name, { loading: true, error: null })

      // GetClientTasks обязан знать текущую задачу, иначе она вернётся
      // в список «Другие задачи по клиенту» дубликатом.
      const payload = { clientId }
      if (name === 'otherTasks') payload.excludeKey = excludeRef.current

      const res = await call(cfg.event, payload)
      inflight.current[name] = false

      if (res.ok) {
        const value = (res.data || {})[cfg.field]
        update(name, {
          data: value === undefined ? null : value,
          loading: false,
          error: null,
          loaded: true,
        })
      } else {
        update(name, { loading: false, error: res.error || 'Ошибка загрузки' })
      }
    },
    [clientId, update],
  )

  // Перечитать разделы, затронутые правкой объекта в 1С.
  const refreshAfter = useCallback(
    (kind) => {
      // create:contract -> contract: создание затрагивает те же разделы.
      const key = String(kind).replace(/^create:/, '')
      const names = AFFECTED[key] || []
      // Обновляем только то, что уже показывали: незагруженное
      // подтянется само при открытии вкладки.
      names.forEach((n) => {
        const st = sectionsRef.current[n]
        if (st && st.loaded) load(n, { force: true })
      })
    },
    [load],
  )

  const refreshAll = useCallback(() => {
    Object.keys(SECTIONS).forEach((n) => {
      const st = sectionsRef.current[n]
      if (st && st.loaded) load(n, { force: true })
    })
  }, [load])

  return { sections, load, refreshAfter, refreshAll }
}
