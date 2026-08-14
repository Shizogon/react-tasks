// Парсинг даты 1С: "dd.MM.yyyy HH:mm:ss"
export function parse1CDate(s) {
  if (!s) return null
  const m = /^(\d{2})\.(\d{2})\.(\d{4})[ T](\d{2}):(\d{2}):(\d{2})$/.exec(s.trim())
  if (!m) return null
  return new Date(+m[3], +m[2] - 1, +m[1], +m[4], +m[5], +m[6])
}

export function formatPhone(raw) {
  if (!raw) return ''
  const d = String(raw).replace(/\D/g, '')
  if (d.length === 11) {
    return `8 (${d.slice(1, 4)}) ${d.slice(4, 7)}-${d.slice(7, 9)}-${d.slice(9)}`
  }
  return raw
}

export function formatClock(date) {
  if (!date) return '--:--'
  const p = (n) => String(n).padStart(2, '0')
  return `${p(date.getHours())}:${p(date.getMinutes())}`
}

// Местное время контрагента: время сотрудника + смещение в часах.
export function clientLocalTime(employeeNow, tzOffsetHours) {
  if (!employeeNow) return null
  return new Date(employeeNow.getTime() + (tzOffsetHours || 0) * 3600 * 1000)
}

// Запас: 1С считает Секунды один раз, React уменьшает их линейно.
// Формат совпадает с 1С-ным "ЧДЦ=1; ЧРД=.".
export function formatReserve(reserve, elapsedSec) {
  if (!reserve || typeof reserve.seconds !== 'number') return null
  const left = reserve.seconds - (elapsedSec || 0)
  const hours = left / 3600
  const text = hours.toFixed(1)
  return {
    text: reserve.suffix ? `${text} ${reserve.suffix}` : text,
    level: reserve.level || 'ok',
    hint: reserve.hint || '',
    expired: left <= 0,
  }
}

// Только дата, без времени — для списков договоров и документов.
export function formatDate(s) {
  const d = parse1CDate(s)
  if (!d) return ''
  const p = (n) => String(n).padStart(2, '0')
  return `${p(d.getDate())}.${p(d.getMonth() + 1)}.${d.getFullYear()}`
}

export function formatDateTime(s) {
  const d = parse1CDate(s)
  if (!d) return ''
  const p = (n) => String(n).padStart(2, '0')
  return `${p(d.getDate())}.${p(d.getMonth() + 1)} ${p(d.getHours())}:${p(d.getMinutes())}`
}

export function formatMoney(n) {
  if (typeof n !== 'number') return ''
  return n.toLocaleString('ru-RU') + ' \u20BD'
}
