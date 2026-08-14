// Единственная точка выхода наружу. Компоненты знают только про call().

import { mockFetch } from './mockTransport.js'

const TIMEOUT_MS = 12000      // было 30с: слишком долго ждать потерянный клик
const GAP_MS = 60             // пауза между запросами в очереди
const AFTER_MODAL_MS = 500    // пауза после закрытия формы 1С
const DEBUG = true

export const isMock = () => !window.V8Proxy

// Кольцевой журнал обмена — читается панелью диагностики.
const LOG_LIMIT = 80
export const transportLog = []

function log(dir, event, payload, ms) {
  const rec = { t: new Date(), dir, event, payload, ms }
  transportLog.push(rec)
  if (transportLog.length > LOG_LIMIT) transportLog.shift()
  if (DEBUG) console.log('[transport]', dir, event, ms === undefined ? '' : ms + 'мс', payload)
}

const sleep = (ms) => new Promise(function (r) { setTimeout(r, ms) })

function withTimeout(promise, event, ms) {
  let timer
  const timeout = new Promise(function (_, reject) {
    timer = setTimeout(function () {
      reject(new Error('1С не отвечает (' + event + ')'))
    }, ms)
  })
  return Promise.race([promise, timeout]).finally(function () {
    clearTimeout(timer)
  })
}

function raw(event, payload) {
  if (isMock()) return mockFetch(event, payload)
  return window.V8Proxy.fetch(event, payload).then(function (r) { return r.json() })
}

// Повторять безопасно только чтение. Действия и открытие форм — нет:
// повтор «Сдать задачу» сдал бы её дважды.
function isIdempotent(event) {
  return event.indexOf('Get') === 0 || event === 'SelectTask'
}

async function attempt(event, payload, ms) {
  const started = Date.now()
  log('->', event, payload)
  const res = await withTimeout(raw(event, payload), event, ms)
  log('<-', event, res, Date.now() - started)
  return res
}

async function once(event, payload) {
  try {
    let res
    try {
      res = await attempt(event, payload, TIMEOUT_MS)
    } catch (e) {
      // Первый клик после закрытия модальной формы 1С теряется:
      // поле HTML ещё не восстановило обработку событий. Для чтения
      // это лечится повтором, и обычно со второго раза проходит.
      if (!isIdempotent(event)) throw e
      log('!', event, 'повтор после ' + e.message)
      await sleep(300)
      res = await attempt(event, payload, TIMEOUT_MS)
    }

    if (!res || typeof res.ok !== 'boolean') {
      return { ok: false, error: 'Некорректный ответ сервера', serverNow: null, data: null }
    }
    return res
  } catch (e) {
    log('x', event, e.message)
    return { ok: false, error: e.message, serverNow: null, data: null }
  }
}

// Мост с 1С построен на клике по одной скрытой кнопке: атрибуты события
// перезаписываются на каждый вызов. Два запроса, отправленные до прихода
// ответа, затирают друг друга — поэтому строго по одному, с паузой.
let chain = Promise.resolve()
let lastWasModal = false

function enqueue(event, payload) {
  const run = chain.then(async function () {
    if (!isMock()) {
      await sleep(lastWasModal ? AFTER_MODAL_MS : GAP_MS)
    }
    lastWasModal = event === 'OpenElement'
    return once(event, payload)
  })
  chain = run.then(function () {}, function () {})
  return run
}

export function call(event, payload) {
  return enqueue(event, payload)
}
