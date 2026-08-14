import { useCallback, useEffect, useState } from 'react'
import { isMock, transportLog } from '../transport/index.js'

// Панель диагностики. Нужна потому, что в поле HTML документа 1С нет
// консоли разработчика: без неё причину поломки видно только гаданием.
// Открывается кнопкой в шапке или сочетанием Ctrl+Alt+D.

function supports(prop, value) {
  try {
    if (window.CSS && window.CSS.supports) return window.CSS.supports(prop, value)
  } catch (e) {
    /* старый движок без CSS.supports */
  }
  // Запасная проверка: присваиваем свойство и смотрим, прижилось ли.
  try {
    const el = document.createElement('div')
    el.style[prop] = value
    return el.style[prop] !== ''
  } catch (e) {
    return false
  }
}

function features() {
  return [
    ['flex gap', supports('gap', '8px')],
    ['calc()', supports('width', 'calc(50% - 4px)')],
    ['CSS grid', supports('display', 'grid')],
    ['position sticky', supports('position', 'sticky')],
    ['CSS vars', supports('--x', '1') || !!(window.CSS && window.CSS.supports)],
    ['PointerEvent', typeof window.PointerEvent === 'function'],
    ['ResizeObserver', typeof window.ResizeObserver === 'function'],
    ['localStorage', (function () { try { return !!window.localStorage } catch (e) { return false } })()],
    ['clipboard', !!(navigator.clipboard && navigator.clipboard.writeText)],
  ]
}

function rect(el) {
  if (!el) return null
  const r = el.getBoundingClientRect()
  return {
    w: Math.round(r.width),
    h: Math.round(r.height),
    top: Math.round(r.top),
  }
}

// Обходим DOM и снимаем размеры всех блоков, участвующих в раскладке.
function measure() {
  const out = []

  const push = function (label, el) {
    const r = rect(el)
    out.push({
      label,
      size: r ? r.w + '×' + r.h : 'нет элемента',
      top: r ? r.top : '',
      overflowY: el ? getComputedStyle(el).overflowY : '',
      position: el ? getComputedStyle(el).position : '',
      scroll: el ? el.scrollHeight + '/' + el.clientHeight : '',
    })
  }

  push('html', document.documentElement)
  push('body', document.body)
  push('.desk-root', document.querySelector('.desk-root'))
  push('.workspace', document.querySelector('.workspace'))

  const splits = document.querySelectorAll('.split')
  for (let i = 0; i < splits.length; i++) {
    const sp = splits[i]
    const dir = sp.className.indexOf('split--row') >= 0 ? 'row' : 'col'
    push('.split #' + i + ' (' + dir + ')', sp)
    const panes = sp.children
    for (let j = 0; j < panes.length; j++) {
      const cls = panes[j].className
      if (cls.indexOf('split-pane') < 0) continue
      push('  pane ' + j, panes[j])
    }
  }

  const bodies = document.querySelectorAll('.block-body')
  for (let i = 0; i < bodies.length; i++) {
    push('.block-body #' + i, bodies[i])
  }

  return out
}

export default function Diagnostics({ open, onClose }) {
  const [tab, setTab] = useState('layout')
  const [rows, setRows] = useState([])
  const [, force] = useState(0)

  const refresh = useCallback(function () {
    setRows(measure())
    force(function (n) { return n + 1 })
  }, [])

  useEffect(
    function () {
      if (!open) return undefined
      refresh()
      const id = setInterval(refresh, 1000)
      return function () { clearInterval(id) }
    },
    [open, refresh],
  )

  if (!open) return null

  return (
    <div className="diag">
      <div className="diag-head">
        <strong>Диагностика</strong>
        <span className="diag-mode">{isMock() ? 'моки' : '1С'}</span>
        <button className={'diag-tab' + (tab === 'layout' ? ' is-active' : '')} onClick={function () { setTab('layout') }}>Раскладка</button>
        <button className={'diag-tab' + (tab === 'css' ? ' is-active' : '')} onClick={function () { setTab('css') }}>Движок</button>
        <button className={'diag-tab' + (tab === 'net' ? ' is-active' : '')} onClick={function () { setTab('net') }}>Обмен</button>
        <button className="diag-tab" onClick={refresh}>Обновить</button>
        <button className="diag-close" onClick={onClose}>×</button>
      </div>

      <div className="diag-body">
        {tab === 'layout' && (
          <table className="diag-table">
            <thead>
              <tr><th>Элемент</th><th>Ш×В</th><th>top</th><th>position</th><th>overflowY</th><th>scroll/client</th></tr>
            </thead>
            <tbody>
              {rows.map(function (r, i) {
                // Высота 0 у контейнера — почти всегда корень проблемы.
                const bad = typeof r.size === 'string' && /×0$/.test(r.size)
                return (
                  <tr key={i} className={bad ? 'is-bad' : ''}>
                    <td>{r.label}</td>
                    <td>{r.size}</td>
                    <td>{r.top}</td>
                    <td>{r.position}</td>
                    <td>{r.overflowY}</td>
                    <td>{r.scroll}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}

        {tab === 'css' && (
          <>
            <table className="diag-table">
              <tbody>
                {features().map(function (f, i) {
                  return (
                    <tr key={i} className={f[1] ? '' : 'is-bad'}>
                      <td>{f[0]}</td>
                      <td>{f[1] ? 'есть' : 'НЕТ'}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
            <p className="diag-ua">{navigator.userAgent}</p>
          </>
        )}

        {tab === 'net' && (
          <table className="diag-table">
            <thead>
              <tr><th>Время</th><th></th><th>Событие</th><th>мс</th><th>Данные</th></tr>
            </thead>
            <tbody>
              {transportLog.slice().reverse().map(function (r, i) {
                return (
                  <tr key={i} className={r.dir === 'x' ? 'is-bad' : ''}>
                    <td>{r.t.toLocaleTimeString()}</td>
                    <td>{r.dir}</td>
                    <td>{r.event}</td>
                    <td>{r.ms === undefined ? '' : r.ms}</td>
                    <td className="diag-payload">
                      {(function () {
                        try {
                          return JSON.stringify(r.payload).slice(0, 160)
                        } catch (e) {
                          return String(r.payload)
                        }
                      })()}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}

// Ctrl+Alt+D — открыть/закрыть, когда кнопку не видно.
export function useDiagnosticsHotkey(toggle) {
  useEffect(
    function () {
      function onKey(e) {
        const code = e.keyCode || 0
        if (e.ctrlKey && e.altKey && (e.key === 'd' || e.key === 'D' || code === 68)) {
          e.preventDefault()
          toggle()
        }
      }
      document.addEventListener('keydown', onKey)
      return function () { document.removeEventListener('keydown', onKey) }
    },
    [toggle],
  )
}
