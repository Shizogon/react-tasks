import { formatDateTime, formatMoney } from '../lib/format.js'

export default function RenewalPane({ task }) {
  const p = task.pane || {}
  return (
    <div className="pane">
      <div className="pane-desc">{p.contract || task.desc}</div>
      <dl className="pane-facts">
        {p.endsAt && (<><dt>Заканчивается</dt><dd>{formatDateTime(p.endsAt)}</dd></>)}
        {p.stage && (<><dt>Этап продления</dt><dd>{p.stage}</dd></>)}
        {p.amount != null && (<><dt>Сумма</dt><dd>{formatMoney(p.amount)}</dd></>)}
      </dl>
    </div>
  )
}
