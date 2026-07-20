import React from 'react';
import ReactDOM from 'react-dom/client';
import TaskTable from './TaskTable';

// Создаём кнопки для связи с 1С
const requestBtn  = document.createElement('button');
const responseBtn = document.createElement('button');
const inboxBtn    = document.createElement('button');

requestBtn.id  = 'V8WebAppEventRequestForwarder';
responseBtn.id = 'V8WebAppEventResponseForwarder';
inboxBtn.id    = 'V8WebAppInboxForwarder';

requestBtn.style.display  = 'none';
responseBtn.style.display = 'none';
inboxBtn.style.display    = 'none';

document.body.appendChild(requestBtn);
document.body.appendChild(responseBtn);
document.body.appendChild(inboxBtn);

window.V8Proxy = {
  fetch: function(eventName, value) {
    var uuid = String(Math.floor(Math.random() * 1e6));
    var type = 'undefined';
    switch (typeof value) {
      case 'string':  type = 'string'; break;
      case 'boolean': type = 'bool';   break;
      case 'number':  type = 'number'; break;
      case 'object':  type = 'json';   break;
    }
    return new Promise(function(resolve) {
      var resp = document.getElementById('V8WebAppEventResponseForwarder');
      var handler = function() {
        if (resp.getAttribute('v8uuid') === uuid) {
          resp.removeEventListener('click', handler);
          var val = resp.value;
          resp.value = '';
          resolve({
            text: function() { return val; },
            json: function() { return JSON.parse(val); },
            blob: function() { return val; }
          });
        }
      };
      resp.addEventListener('click', handler);

      var req = document.getElementById('V8WebAppEventRequestForwarder');
      req.setAttribute('v8eventname', eventName);
      req.setAttribute('v8uuid', uuid);
      req.setAttribute('v8type', type);
      req.value = JSON.stringify(value !== undefined ? value : null);
      req.click();
      req.value = '';
    });
  },

  send: function(eventName, value) {
    var btn = document.getElementById('V8WebAppInboxForwarder');
    btn.setAttribute('eventName', eventName);
    btn.value = JSON.stringify(value !== undefined ? value : null);
    btn.click();
  },

  sendResponse: function(uuid, value) {
    var btn = document.getElementById('V8WebAppEventResponseForwarder');
    btn.setAttribute('v8uuid', uuid);
    btn.value = value;
    btn.click();
  }
};

ReactDOM.createRoot(document.getElementById('root')).render(<TaskTable />);