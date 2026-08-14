import { useCallback, useEffect, useRef, useState } from 'react'
import { call } from '../transport/index.js'
import { parse1CDate } from '../lib/format.js'

// Всё состояние рабочего стола. Компоненты ничего не знают о транспорте.
export function useDesk() {
  const [task, setTask] = useState(null)
  const [client, setClient] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const [notice, setNotice] = useState(null)
  const [empty, setEmpty] = useState(false)

  // Смещение часов сотрудника относительно машины куратора.
  const [employeeOffsetMs, setEmployeeOffsetMs] = useState(0)
  // Момент, от которого отсчитывается «протикавшее» время запаса.
  const [reserveBase, setReserveBase] = useState(() => Date.now())

  const inflight = useRef(false)

  const apply = useCallback((res, { keepTaskOnEmpty } = {}) => {
    if (res.serverNow) {
      const srv = parse1CDate(res.serverNow)
      if (srv) setEmployeeOffsetMs(srv.getTime() - Date.now())
    }
    if (!res.ok) {
      setError(res.error || 'Неизвестная ошибка')
      return false
    }
    setError(null)

    const d = res.data || {}
    if (d.cancelled) {
      setNotice('Действие отменено, задача не изменилась')
      return true
    }
    if (d.repeated) {
      setNotice('Задача не изменилась')
    } else {
      setNotice(null)
    }

    if (d.client !== undefined) setClient(d.client)

    if (d.task !== undefined && !keepTaskOnEmpty) {
      setTask(d.task)
      setReserveBase(Date.now())
    }
    setEmpty(d.task === null && !d.client)
    return true
  }, [])

  const guard = useCallback(async (fn) => {
    if (inflight.current) return
    inflight.current = true
    setBusy(true)
    try {
      return await fn()
    } finally {
      inflight.current = false
      setBusy(false)
    }
  }, [])

  // Следующий контрагент. Только по явной кнопке.
  const getNextTask = useCallback(
    () => guard(async () => apply(await call('GetNextTask', {}))),
    [guard, apply],
  )

  // Другая задача того же контрагента.
  const selectTask = useCallback(
    (key) => guard(async () => apply(await call('SelectTask', { key }))),
    [guard, apply],
  )

  // Действие по задаче. Карточку к следующему контрагенту не двигает.
  const runAction = useCallback(
    (action) =>
      guard(async () => {
        if (!task) return
        const res = await call('TaskAction', { action, key: task.key, payload: {} })
        apply(res)
        if (res.ok && res.data && res.data.task === null) {
          setNotice('Задача закрыта. Возьмите другую по клиенту или нового контрагента.')
        }
      }),
    [guard, apply, task],
  )

  useEffect(() => {
    getNextTask()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Открытие объекта 1С. Возвращает вид объекта, чтобы вызывающий
  // знал, какие разделы перечитать после закрытия формы.
  const openElement = useCallback(
    (kind, ref, extra) =>
      guard(async () => {
        const res = await call('OpenElement', { kind, ref, ...(extra || {}) })
        if (!res.ok) {
          setError(res.error || 'Не удалось открыть объект')
          return null
        }
        setError(null)
        // 1С отвечает, когда форма ЗАКРЫТА (см. contract-v1.md §7).
        // changed=false — куратор просто посмотрел, перечитывать нечего.
        return res.data && res.data.changed ? kind : null
      }),
    [guard],
  )

  return {
    task,
    client,
    currentUser: 'u-1',
    busy,
    error,
    notice,
    empty,
    employeeOffsetMs,
    reserveBase,
    getNextTask,
    selectTask,
    runAction,
    openElement,
    dismissNotice: () => setNotice(null),
  }
}
