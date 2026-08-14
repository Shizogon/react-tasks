// Моковый транспорт. Реализует те же события, что будет отдавать обработка 1С.
// Держит состояние в памяти: сданные задачи исчезают, «Получить задачу»
// переключает контрагента по кругу.

import { CLIENTS } from '../mock/fixtures.js'

const LATENCY = 250

// Изменяемая копия — чтобы сдача задачи реально что-то меняла
let clients = JSON.parse(JSON.stringify(CLIENTS))
let cursor = -1
let currentKey = null

// Управление из dev-панели
export const mockControls = {
  latency: LATENCY,
  failNext: false,
  reset() {
    clients = JSON.parse(JSON.stringify(CLIENTS))
    cursor = -1
    currentKey = null
  },
}

const pause = () => new Promise((r) => setTimeout(r, mockControls.latency))

function now1C() {
  const d = new Date()
  const p = (n) => String(n).padStart(2, '0')
  return `${p(d.getDate())}.${p(d.getMonth() + 1)}.${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`
}

function envelope(data) {
  return { ok: true, error: null, serverNow: now1C(), data }
}

function findClientByTaskKey(key) {
  return clients.find((c) => c.tasks.some((t) => t.key === key))
}

// Собирает Task в том виде, в котором его отдаёт 1С:
// поля контрагента и контактного лица уже вшиты в задачу.
function buildTask(client, task) {
  if (!task) return null
  const contact = client.contacts.find((k) => k.id === task.contactId) || null
  return {
    ...task,
    clientId: client.clientId,
    clientName: client.clientName,
    clientTzOffset: client.clientTzOffset,
    contactName: contact ? contact.name : '',
    position: contact ? contact.position : '',
    reserve: contact ? contact.reserve : null,
  }
}

function buildBundle(client, excludeKey) {
  return {
    clientId: client.clientId,
    contacts: client.contacts,
    otherTasks: client.tasks
      .filter((t) => t.key !== excludeKey)
      .map((t) => ({
        key: t.key,
        title: t.title,
        color: t.color,
        desc: t.desc,
        contactName: (client.contacts.find((k) => k.id === t.contactId) || {}).name || '',
      })),
    specTasks: client.specTasks,
  }
}
// contracts / documents / requisites намеренно НЕ входят в bundle:
// они тянутся лениво при открытии вкладки.

// --- События ---------------------------------------------------------------

const handlers = {
  // Следующий контрагент. Вызывается только по кнопке «Получить задачу».
  async GetNextTask() {
    for (let i = 0; i < clients.length; i++) {
      cursor = (cursor + 1) % clients.length
      const client = clients[cursor]
      if (client.tasks.length) {
        const task = client.tasks[0]
        currentKey = task.key
        return envelope({
          task: buildTask(client, task),
          repeated: false,
          client: buildBundle(client, task.key),
        })
      }
    }
    currentKey = null
    return envelope({ task: null, repeated: false, client: null })
  },

  // Переключение на другую задачу того же контрагента.
  async SelectTask({ key }) {
    const client = findClientByTaskKey(key)
    if (!client) return { ok: false, error: 'Задача не найдена', serverNow: now1C(), data: null }
    const task = client.tasks.find((t) => t.key === key)
    currentKey = key
    return envelope({
      task: buildTask(client, task),
      repeated: false,
      client: buildBundle(client, key),
    })
  },

  // Действие по задаче. Следующую задачу НЕ выдаёт.
  async TaskAction({ action, key }) {
    const client = findClientByTaskKey(key)
    if (!client) return { ok: false, error: 'Задача не найдена', serverNow: now1C(), data: null }

    // Не закрывающие действия
    if (['call', 'openTask', 'openClient'].includes(action)) {
      const task = client.tasks.find((t) => t.key === key)
      return envelope({
        task: buildTask(client, task),
        repeated: true,
        cancelled: false,
        client: buildBundle(client, key),
      })
    }

    // Закрывающие: задача уходит из выборки
    client.tasks = client.tasks.filter((t) => t.key !== key)
    currentKey = null
    return envelope({
      task: null,
      repeated: false,
      cancelled: false,
      client: buildBundle(client, key),
    })
  },

  // Открытие объекта в 1С. Отвечает ПОСЛЕ закрытия формы.
  // В моках имитируем: половина открытий что-то меняет.
  async OpenElement({ kind, ref, column, priority }) {
    // 1С сама решает, какую форму открыть: развилка по колонке и
    // приоритету повторяет ОчередьЗадачВыбор из старого стола.
    if (kind === 'specTask') {
      const form =
        column === 'priority' && priority !== -1 && priority !== -2
          ? 'ФормаДействийСЗадачами'
          : 'ФормаБизнесПроцессаОбещание'
      console.log('[mock] открыла бы', form, 'для', ref)
    }
    if (String(kind).startsWith('create:')) {
      console.log('[mock] открыла бы форму создания:', kind, 'для клиента', ref)
      return envelope({ changed: false, kind, ref })
    }
    const changed = Math.random() < 0.5
    if (changed && kind === 'contact') {
      // видимое подтверждение, что перечитывание сработало
      for (const c of clients) {
        const k = c.contacts.find((x) => x.id === ref)
        if (k) k.tasks30d = (k.tasks30d || 0) + 1
      }
    }
    return envelope({ changed, kind, ref })
  },

  async GetContracts({ clientId }) {
    const client = clients.find((c) => c.clientId === clientId)
    return envelope({ contracts: client ? client.contracts : [] })
  },

  async GetDocuments({ clientId }) {
    const client = clients.find((c) => c.clientId === clientId)
    return envelope({ documents: client ? client.documents : [] })
  },

  async GetRequisites({ clientId }) {
    const client = clients.find((c) => c.clientId === clientId)
    return envelope({ requisites: client ? client.requisites : null })
  },

  async GetContacts({ clientId }) {
    const client = clients.find((c) => c.clientId === clientId)
    return envelope({ contacts: client ? client.contacts : [] })
  },

  async GetClientTasks({ clientId, excludeKey }) {
    const client = clients.find((c) => c.clientId === clientId)
    return envelope({ otherTasks: client ? buildBundle(client, excludeKey).otherTasks : [] })
  },

  async GetSpecTasks({ clientId }) {
    const client = clients.find((c) => c.clientId === clientId)
    return envelope({ specTasks: client ? client.specTasks : [] })
  },
}

export async function mockFetch(event, payload) {
  await pause()
  if (mockControls.failNext) {
    mockControls.failNext = false
    return { ok: false, error: 'Тестовая ошибка транспорта', serverNow: now1C(), data: null }
  }
  const handler = handlers[event]
  if (!handler) return { ok: false, error: `Неизвестное событие: ${event}`, serverNow: now1C(), data: null }
  return handler(payload || {})
}
