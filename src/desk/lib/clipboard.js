// Копирование в буфер обмена.
//
// В web-движке 1С navigator.clipboard отсутствует (проверено панелью
// диагностики), поэтому основной путь — старый execCommand через
// временный textarea. Он работает только внутри обработчика реального
// события пользователя, что у нас и есть: вызов идёт из клика по меню.

export async function copyText(text) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch (e) {
      // разрешение не выдано — падаем в запасной путь
    }
  }

  try {
    const ta = document.createElement('textarea')
    ta.value = text
    // Вне экрана, но не display:none — иначе выделение не сработает.
    ta.style.position = 'fixed'
    ta.style.top = '-1000px'
    ta.style.opacity = '0'
    ta.setAttribute('readonly', '')
    document.body.appendChild(ta)
    ta.select()
    ta.setSelectionRange(0, text.length)
    const ok = document.execCommand('copy')
    document.body.removeChild(ta)
    return ok
  } catch (e) {
    return false
  }
}
