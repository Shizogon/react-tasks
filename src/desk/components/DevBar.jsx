import { useState } from 'react'
import { mockControls } from '../transport/mockTransport.js'

// Виден только на моках. В сборке под 1С не рендерится (isMock() === false).
export default function DevBar() {
  const [latency, setLatency] = useState(mockControls.latency)

  return (
    <div className="devbar">
      <strong>Моки</strong>
      <label>
        задержка
        <input
          type="range"
          min="0"
          max="2000"
          step="100"
          value={latency}
          onChange={(e) => {
            const v = +e.target.value
            setLatency(v)
            mockControls.latency = v
          }}
        />
        {latency} мс
      </label>
      <button onClick={() => { mockControls.failNext = true }}>Уронить следующий запрос</button>
      <button onClick={() => { mockControls.reset(); location.reload() }}>Сбросить данные</button>
    </div>
  )
}
