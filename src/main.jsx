import React from 'react'
import { createRoot } from 'react-dom/client'
import Desk from './desk/Desk.jsx'

// В dev-сервере мост не нужен: транспорт сам уйдёт на моки.
// В сборке — ставим V8Proxy, и моки отключаются автоматически.
if (!import.meta.env.DEV) {
  installV8Proxy()
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Desk />
  </React.StrictMode>,
)

function installV8Proxy() {
  const mk = (id) => {
    const b = document.createElement('button')
    b.id = id
    b.style.display = 'none'
    document.body.appendChild(b)
    return b
  }
  mk('V8WebAppEventRequestForwarder')
  mk('V8WebAppEventResponseForwarder')
  mk('V8WebAppInboxForwarder')

  window.V8Proxy = {
    fetch(eventName, value) {
      const uuid = String(Math.floor(Math.random() * 1e6))
      const type = { string: 'string', boolean: 'bool', number: 'number', object: 'json' }[typeof value] || 'undefined'
      return new Promise((resolve) => {
        const resp = document.getElementById('V8WebAppEventResponseForwarder')
        const handler = () => {
          if (resp.getAttribute('v8uuid') !== uuid) return
          resp.removeEventListener('click', handler)
          const val = resp.value
          resp.value = ''
          resolve({ text: () => val, json: () => JSON.parse(val), blob: () => val })
        }
        resp.addEventListener('click', handler)
        const req = document.getElementById('V8WebAppEventRequestForwarder')
        req.setAttribute('v8eventname', eventName)
        req.setAttribute('v8uuid', uuid)
        req.setAttribute('v8type', type)
        req.value = JSON.stringify(value !== undefined ? value : null)
        req.click()
        req.value = ''
      })
    },
    send(eventName, value) {
      const btn = document.getElementById('V8WebAppInboxForwarder')
      btn.setAttribute('eventName', eventName)
      btn.value = JSON.stringify(value !== undefined ? value : null)
      btn.click()
    },
    sendResponse(uuid, value) {
      const btn = document.getElementById('V8WebAppEventResponseForwarder')
      btn.setAttribute('v8uuid', uuid)
      btn.value = value
      btn.click()
    },
  }
}