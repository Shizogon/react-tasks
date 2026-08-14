import { formatMoney } from '../lib/format.js'

export default function ReceivablesPane({ task }) {
  const docs = (task.pane && task.pane.docs) || []
  const total = docs.reduce((s, d) => s + (d.sum || 0), 0)
  return (
    <div className="pane">
      <div className="pane-desc">{task.desc}</div>
      <table className="pane-table">
        <tbody>
          {docs.map((d, i) => (
            <tr key={i}>
              <td>{d.name}</td>
              <td className="num">{formatMoney(d.sum)}</td>
            </tr>
          ))}
          <tr className="total">
            <td>Итого</td>
            <td className="num">{formatMoney(total)}</td>
          </tr>
        </tbody>
      </table>
    </div>
  )
}
