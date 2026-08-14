// Обёртка над разделом: состояние загрузки, ошибка, пустота и кнопка
// «обновить». Нужна, чтобы каждый список не переизобретал эти четыре
// состояния заново.
export default function Section({ state, empty, onRefresh, children }) {
  if (!state || (!state.loaded && !state.loading && !state.error)) {
    return <p className="empty">Нет данных.</p>
  }

  return (
    <>
      {state.error && (
        <div className="section-error">
          {state.error}
          <button className="link" onClick={onRefresh}>Повторить</button>
        </div>
      )}

      {state.loading && !state.loaded && <p className="empty">Загрузка…</p>}

      {state.loaded && (
        <>
          {(!state.data || state.data.length === 0) ? (
            <p className="empty">{empty}</p>
          ) : (
            children
          )}
          {state.loading && <span className="section-refreshing">обновляется…</span>}
        </>
      )}
    </>
  )
}
