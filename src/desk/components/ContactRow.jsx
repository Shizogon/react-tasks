import { formatPhone, formatReserve } from '../lib/format.js'

// Один компонент и в шапке карточки, и в списке «Контактные лица».
// Данные одинаковые, отличается только модификатор.
export default function ContactRow({ contact, elapsedSec, onCall, compact, clickable }) {
  const reserve = formatReserve(contact.reserve, elapsedSec)

  return (
    <div
      className={
        'contact' +
        (compact ? ' contact--compact' : '') +
        (clickable ? ' contact--clickable' : '')
      }
      title={clickable ? 'Двойной клик — открыть контактное лицо' : undefined}
    >
      <div className="contact-metrics">
        <span className="metric" title="Задач за 30 дней">
          {contact.tasks30d != null ? contact.tasks30d : '—'}
        </span>
        <span
          className={'metric metric--reserve is-' + (reserve ? reserve.level : 'muted')}
          title={reserve ? reserve.hint : 'Запас не рассчитан'}
        >
          {reserve ? reserve.text : '—'}
        </span>
      </div>

      <div className="contact-main">
        <div className="contact-line">
          <span className="contact-name">
            {contact.name}
            {contact.position && <span className="contact-pos"> ({contact.position})</span>}
          </span>
          <button className="phone" onClick={() => onCall && onCall(contact.phone)}>
            {formatPhone(contact.phone)}
          </button>
        </div>
        <div className="contact-line">
          <span className="contact-sub">
            {contact.isLpr && <span className="lpr">ЛПР</span>}
            {contact.email && <a className="mail" href={'mailto:' + contact.email}>{contact.email}</a>}
          </span>
          {contact.mobile && (
            <button className="phone" onClick={() => onCall && onCall(contact.mobile)}>
              {formatPhone(contact.mobile)}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
