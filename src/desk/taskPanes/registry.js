// Реестр панелей задачи. Левый верхний блок карточки различается по типу.
//
// Правила:
//  - ключ = task.type, ровно как приходит из 1С;
//  - неизвестный тип не ломает экран, отдаётся DefaultPane;
//  - панель получает { task, client } и рисует ТОЛЬКО содержательную часть.
//    Шапка (плашка, время, запас), блок КЛ и кнопки — общие, живут в TaskCard.
//
// Добавление типа = один импорт и одна строка в PANES. Больше нигде.

import DefaultPane from './DefaultPane.jsx'
import MissedPane from './MissedPane.jsx'
import CuratorTaskPane from './CuratorTaskPane.jsx'
import RenewalPane from './RenewalPane.jsx'
import ReceivablesPane from './ReceivablesPane.jsx'
import NoTasksPane from './NoTasksPane.jsx'

const PANES = {
  'Пропущенный': MissedPane,
  'ЗадачаКуратора': CuratorTaskPane,
  'Продление': RenewalPane,
  'Дебиторка': ReceivablesPane,
  'КЛБезЗадач': NoTasksPane,
}

export function paneFor(type) {
  return PANES[type] || DefaultPane
}

export function knownTypes() {
  return Object.keys(PANES)
}
