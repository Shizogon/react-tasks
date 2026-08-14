import { useEffect, useLayoutEffect, useRef, useState } from 'react'

// Контекстное меню строки. Пункты приходят массивом:
// { id, label, hint, hidden, disabled, separator }

export function useContextMenu() {
  const [menu, setMenu] = useState(null) // { x, y, row }
  const open = (e, row) => {
    e.preventDefault()
    setMenu({ x: e.clientX, y: e.clientY, row })
  }
  return { menu, open, close: () => setMenu(null) }
}

export default function ContextMenu({ menu, items, onPick, onClose }) {
  const ref = useRef(null)
  const [pos, setPos] = useState({ x: 0, y: 0 })

  // Не даём меню вылезти за край окна.
  useLayoutEffect(() => {
    if (!menu || !ref.current) return
    const r = ref.current.getBoundingClientRect()
    setPos({
      x: Math.min(menu.x, window.innerWidth - r.width - 8),
      y: Math.min(menu.y, window.innerHeight - r.height - 8),
    })
  }, [menu])

  useEffect(() => {
    if (!menu) return
    const onDown = (e) => {
      if (ref.current && !ref.current.contains(e.target)) onClose()
    }
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    window.addEventListener('resize', onClose)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
      window.removeEventListener('resize', onClose)
    }
  }, [menu, onClose])

  if (!menu) return null

  const visible = items.filter((i) => !i.hidden)

  return (
    <div className="ctx" ref={ref} style={{ left: pos.x, top: pos.y }} role="menu">
      {visible.map((i, idx) =>
        i.separator ? (
          <div key={'sep' + idx} className="ctx-sep" />
        ) : (
          <button
            key={i.id}
            className="ctx-item"
            role="menuitem"
            disabled={i.disabled}
            onClick={() => {
              onClose()
              onPick(i.id, menu.row)
            }}
          >
            <span className="ctx-label">{i.label}</span>
            {i.hint && <span className="ctx-hint">{i.hint}</span>}
          </button>
        ),
      )}
    </div>
  )
}
