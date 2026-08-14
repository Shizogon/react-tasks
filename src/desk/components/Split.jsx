import { useCallback, useEffect, useRef, useState } from 'react'

// Разделитель между блоками, аналог растяжки в управляемых формах 1С.
//
// Два решения продиктованы старым web-движком 1С:
//
// 1. Никаких Pointer Events и setPointerCapture — захват указателя не
//    работает, перетаскивание срывается на первом же пикселе. Слушатели
//    на время перетаскивания вешаются на document.
//
// 2. Никакого CSS Grid. Проценты в grid-template-rows требуют определённой
//    высоты контейнера; когда высота приходит через flex-grow, старый
//    движок считает её неопределённой, строки схлопываются в auto и блок
//    растёт по содержимому вместо того, чтобы скроллиться. Абсолютное
//    позиционирование от таких требований свободно.

const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const KEY = 'desk.split.'
const HALF = 4 // половина ширины полоски, px

function load(key, fallback) {
  if (!key) return fallback
  try {
    const v = localStorage.getItem(KEY + key)
    if (v === null) return fallback
    const n = Number(v)
    return isNaN(n) ? fallback : n
  } catch (e) {
    return fallback
  }
}

function save(key, value) {
  if (!key) return
  try {
    localStorage.setItem(KEY + key, String(value))
  } catch (e) {
    // приватный режим или webview без хранилища — не критично
  }
}

export default function Split({
  dir = 'row',
  initial = 0.5,
  min = 0.15,
  storageKey,
  children,
}) {
  const [first, second] = children
  const isRow = dir === 'row'
  const [ratio, setRatio] = useState(function () { return load(storageKey, initial) })
  const [dragging, setDragging] = useState(false)
  const boxRef = useRef(null)

  const apply = useCallback(
    function (r) {
      const v = clamp(r, min, 1 - min)
      setRatio(v)
      save(storageKey, v)
    },
    [min, storageKey],
  )

  const ratioFromPoint = useCallback(
    function (clientX, clientY) {
      const box = boxRef.current
      if (!box) return null
      const rect = box.getBoundingClientRect()
      if (isRow) {
        if (!rect.width) return null
        return (clientX - rect.left) / rect.width
      }
      if (!rect.height) return null
      return (clientY - rect.top) / rect.height
    },
    [isRow],
  )

  useEffect(
    function () {
      if (!dragging) return undefined

      function onMove(e) {
        const r = ratioFromPoint(e.clientX, e.clientY)
        if (r !== null) apply(r)
        if (e.preventDefault) e.preventDefault()
      }

      function onTouchMove(e) {
        if (!e.touches || !e.touches.length) return
        const t = e.touches[0]
        const r = ratioFromPoint(t.clientX, t.clientY)
        if (r !== null) apply(r)
        if (e.preventDefault) e.preventDefault()
      }

      function stop() {
        setDragging(false)
      }

      document.addEventListener('mousemove', onMove, true)
      document.addEventListener('mouseup', stop, true)
      document.addEventListener('touchmove', onTouchMove, true)
      document.addEventListener('touchend', stop, true)
      document.addEventListener('touchcancel', stop, true)
      window.addEventListener('blur', stop)

      return function () {
        document.removeEventListener('mousemove', onMove, true)
        document.removeEventListener('mouseup', stop, true)
        document.removeEventListener('touchmove', onTouchMove, true)
        document.removeEventListener('touchend', stop, true)
        document.removeEventListener('touchcancel', stop, true)
        window.removeEventListener('blur', stop)
      }
    },
    [dragging, ratioFromPoint, apply],
  )

  useEffect(
    function () {
      if (!dragging) return undefined
      const prev = document.body.style.userSelect
      document.body.style.userSelect = 'none'
      document.body.style.webkitUserSelect = 'none'
      return function () {
        document.body.style.userSelect = prev
        document.body.style.webkitUserSelect = prev
      }
    },
    [dragging],
  )

  function onMouseDown(e) {
    if (e.button !== undefined && e.button !== 0) return
    setDragging(true)
    if (e.preventDefault) e.preventDefault()
  }

  function onKeyDown(e) {
    const key = e.key || ''
    const code = e.keyCode || 0
    const back = isRow ? 'ArrowLeft' : 'ArrowUp'
    const fwd = isRow ? 'ArrowRight' : 'ArrowDown'
    if (key === back || (isRow ? code === 37 : code === 38)) apply(ratio - 0.02)
    else if (key === fwd || (isRow ? code === 39 : code === 40)) apply(ratio + 0.02)
    else if (key === 'Home' || code === 36) apply(initial)
    else return
    if (e.preventDefault) e.preventDefault()
  }

  const pct = (ratio * 100).toFixed(2) + '%'
  const before = 'calc(' + pct + ' - ' + HALF + 'px)'
  const after = 'calc(' + pct + ' + ' + HALF + 'px)'

  // Абсолютные координаты вместо grid: работают при любой высоте родителя.
  const styleA = isRow
    ? { left: 0, top: 0, bottom: 0, width: before }
    : { left: 0, right: 0, top: 0, height: before }

  const styleG = isRow
    ? { top: 0, bottom: 0, left: before, width: HALF * 2 }
    : { left: 0, right: 0, top: before, height: HALF * 2 }

  const styleB = isRow
    ? { top: 0, bottom: 0, right: 0, left: after }
    : { left: 0, right: 0, bottom: 0, top: after }

  return (
    <div
      ref={boxRef}
      className={'split split--' + dir + (dragging ? ' is-dragging' : '')}
    >
      <div className="split-pane" style={styleA}>{first}</div>
      <div
        className="gutter"
        style={styleG}
        role="separator"
        tabIndex={0}
        aria-orientation={isRow ? 'vertical' : 'horizontal'}
        aria-valuenow={Math.round(ratio * 100)}
        aria-valuemin={Math.round(min * 100)}
        aria-valuemax={Math.round((1 - min) * 100)}
        onMouseDown={onMouseDown}
        onTouchStart={function () { setDragging(true) }}
        onDoubleClick={function () { apply(initial) }}
        onKeyDown={onKeyDown}
        title="Потяните, чтобы изменить размер. Двойной клик — сброс."
      >
        <span className="gutter-grip" />
      </div>
      <div className="split-pane" style={styleB}>{second}</div>
    </div>
  )
}
