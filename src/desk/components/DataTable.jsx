import { useMemo, useState } from 'react'

// Таблица с сортировкой по клику на заголовок, как в списках 1С.
// Колонка описывается объектом:
//   { id, label, width, align, sortable, value, render, className }
//   value(row) -> примитив для сортировки; render(row) -> что показать.
// Если value не задан, сортируем по render, если и он не задан — по row[id].
//
// Сортировка живёт в компоненте, а не на сервере: список по одному
// контрагенту короткий, гонять запрос ради порядка строк незачем.

function defaultValue(col, row) {
  if (col.value) return col.value(row)
  return row[col.id]
}

// Пустые значения всегда внизу, независимо от направления —
// иначе при сортировке по дате окончания сверху окажутся
// договоры вообще без даты.
function compare(a, b) {
  const aEmpty = a === null || a === undefined || a === ''
  const bEmpty = b === null || b === undefined || b === ''
  if (aEmpty && bEmpty) return 0
  if (aEmpty) return 1
  if (bEmpty) return -1
  if (typeof a === 'number' && typeof b === 'number') return a - b
  if (typeof a === 'boolean') return a === b ? 0 : a ? -1 : 1
  return String(a).localeCompare(String(b), 'ru')
}

export default function DataTable({
  columns,
  rows,
  rowKey = (r) => r.id,
  defaultSort,
  rowClass,
  onRowDoubleClick,
  onRowContextMenu,
  onCellDoubleClick,
}) {
  const [sort, setSort] = useState(defaultSort || null) // { id, dir: 1|-1 }

  const sorted = useMemo(() => {
    if (!sort) return rows
    const col = columns.find((c) => c.id === sort.id)
    if (!col) return rows
    // slice, чтобы не мутировать исходный массив из состояния
    return rows.slice().sort((x, y) => compare(defaultValue(col, x), defaultValue(col, y)) * sort.dir)
  }, [rows, sort, columns])

  const toggle = (col) => {
    if (col.sortable === false) return
    setSort((s) => {
      if (!s || s.id !== col.id) return { id: col.id, dir: 1 }
      if (s.dir === 1) return { id: col.id, dir: -1 }
      return null // третий клик снимает сортировку, как в 1С
    })
  }

  return (
    <table className="dt">
      <thead>
        <tr>
          {columns.map((c) => {
            const active = sort && sort.id === c.id
            return (
              <th
                key={c.id}
                style={c.width ? { width: c.width } : undefined}
                className={
                  (c.align === 'right' ? 'ta-r ' : '') +
                  (c.sortable === false ? 'no-sort ' : '') +
                  (active ? 'is-sorted' : '')
                }
                onClick={() => toggle(c)}
                title={c.sortable === false ? undefined : 'Сортировать'}
              >
                <span className="th-label">{c.label}</span>
                {active && <span className="th-arrow">{sort.dir === 1 ? '↑' : '↓'}</span>}
              </th>
            )
          })}
        </tr>
      </thead>
      <tbody>
        {sorted.map((row) => (
          <tr
            key={rowKey(row)}
            className={rowClass ? rowClass(row) : undefined}
            onDoubleClick={onRowDoubleClick ? () => onRowDoubleClick(row) : undefined}
            onContextMenu={onRowContextMenu ? (e) => onRowContextMenu(e, row) : undefined}
          >
            {columns.map((c) => (
              <td
                key={c.id}
                className={(c.align === 'right' ? 'ta-r ' : '') + (c.className || '')}
                onDoubleClick={
                  onCellDoubleClick
                    ? (e) => {
                        e.stopPropagation()
                        onCellDoubleClick(row, c.id)
                      }
                    : undefined
                }
              >
                {c.render ? c.render(row) : row[c.id]}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}
