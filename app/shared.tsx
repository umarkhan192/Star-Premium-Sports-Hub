import { useRef, useEffect, useState } from 'react'
import { X, Printer, MessageCircle, Clock3, MapPin } from 'lucide-react'
import {
  type Booking,
  activities,
  money,
  discount,
  paid,
  stamp,
  range,
  methods,
} from '../lib/model'
import { address, venue, contact, email, photo } from '../lib/info'
export function Logo() {
  return (
    <span className="brand">
      <img src={photo('badge.png')} alt="" />
      <span>
        Star Premium<small>Sports Hub</small>
      </span>
    </span>
  )
}
export function Whats() {
  return (
    <svg
      width="21"
      height="21"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden
    >
      <path d="M12 1.7A10.2 10.2 0 0 0 3 16.8L1.5 22.5l5.8-1.6A10.2 10.2 0 1 0 12 1.7zm0 1.8a8.4 8.4 0 1 1-4.5 15.5l-3.4.9.9-3.4A8.4 8.4 0 0 1 12 3.5z" />
      <path d="M8 7.2q.9-.5 1.4.3l1 2.2c.2.5-.1.8-.8 1.5-.2.3-.2.5 0 .8q1.2 1.9 3.4 2.7c.4.2.6 0 .8-.2l1-1.2q.2-.3.8 0l2.1 1c.6.2.4 1 0 1.9-.5.9-1.8 1.4-3 1.1-3.6-.8-7.4-4.4-7.8-7.1-.2-1.1.2-2.2 1.1-3z" />
    </svg>
  )
}
export function Modal({
  close,
  title,
  children,
  wide = false,
  workspace = false,
}: {
  close: () => void
  title: string
  children: React.ReactNode
  wide?: boolean
  workspace?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current!
    d.showModal()
    document.body.style.overflow = 'hidden'
    return () => {
      d.close()
      document.body.style.overflow = ''
    }
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      className={workspace ? 'workspace' : wide ? 'wide' : ''}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      {workspace ? (
        children
      ) : (
        <div className="inside">
          <div className="pair modalhead">
            <h2>{title}</h2>
            <button className="icon" aria-label="Close" onClick={close}>
              <X />
            </button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  )
}
export function Method({ value = methods[0] }: { value?: string }) {
  return (
    <label>
      Payment method
      <select name="method" defaultValue={value}>
        {methods.map((m) => (
          <option key={m}>{m}</option>
        ))}
      </select>
    </label>
  )
}
export function Slip({ b, demo }: { b: Booking; demo: boolean }) {
  const [format, setFormat] = useState<'a4' | '58' | '80'>('a4')
  const phone = b.phone.replace(/[^0-9]/g, '').replace(/^0/, '92')
  const customerChat = /^923\d{9}$/.test(phone) ? phone : ''
  const collected = paid(b),
    due = b.status === 'Cancelled' ? 0 : b.total - collected
  const message = [
    venue + ' · Samundri',
    b.id + ' · ' + b.status,
    activities[b.a] + ' × ' + b.qty,
    stamp(b.start, true) + ' · ' + range(b.start, b.duration),
    ...(discount(b) ? ['Member discount −Rs. 100'] : []),
    'Charge ' +
      money(b.total) +
      ' | Received ' +
      money(collected) +
      ' | Due ' +
      money(due),
    address,
    'WhatsApp ' + contact,
    demo ? 'Demo only' : '',
  ].join('\n')
  return (
    <div className="receipt invoice8" data-format={format}>
      <style>{`@media print { @page { size: ${format === 'a4' ? 'A4' : 'auto'}; margin: ${format === 'a4' ? '12mm' : '2mm'}; } }`}</style>
      <label className="noPrint invoiceFormat">Print format
        <select value={format} onChange={e => setFormat(e.target.value as typeof format)}>
          <option value="a4">A4 invoice</option><option value="58">58 mm receipt</option><option value="80">80 mm receipt</option>
        </select>
      </label>
      <img src={photo('badge.png')} alt="" />
      <h3>{venue}</h3>
      <div className="invoiceHeading">{b.payments.length ? 'BOOKING PAYMENT STATEMENT' : 'BOOKING INVOICE'}</div>
      <p>
        {address}
        <br />
        {contact} · {email}
      </p>
      {demo && <p className="notice">Demo only · No real reservation</p>}
      <div className="pair">
        <b>Ref: {b.id}</b>
        <b className="tag">{b.status}</b>
      </div>
      <div className="pair">
        <b>{b.name}</b>
        <span>•••• {b.phone.slice(-4)}</span>
      </div>
      <div className="pair">
        <b>
          {activities[b.a]} {b.a !== 0 && '× ' + b.qty}
        </b>
        <span>{b.duration} hr</span>
      </div>
      <div className="pair">
        <span>{stamp(b.start, true)}</span>
        <span>{range(b.start, b.duration)}</span>
      </div>
      {[...new Set(b.rates)].map((p) => (
        <div key={p} className="pair">
          <span>
            {b.rates.filter((v) => v === p).length} hr × {money(p)}
            {b.a !== 0 ? ' × ' + b.qty : ''}
          </span>
          <b>{money(p * b.rates.filter((v) => v === p).length * b.qty)}</b>
        </div>
      ))}
      {discount(b) > 0 && (
        <div className="pair">
          <span>Member discount · 100 pts</span>
          <b>−Rs. 100</b>
        </div>
      )}
      {b.earnedAt != null && (
        <div className="pair">
          <span>Cricket points earned</span>
          <b>+10</b>
        </div>
      )}
      {b.reward?.returnedAt != null && (
        <div className="pair">
          <span>Points restored</span>
          <b>+100</b>
        </div>
      )}
      <div className="pair">
        <b>{discount(b) ? 'After discount' : 'Booked value'}</b>
        <b>{money(b.total)}</b>
      </div>
      {b.payments.map((p) => (
        <div className="pair" key={p.id}>
          <span>
            {p.amount < 0 ? 'Refund' : 'Receipt'} #
            {p.id.slice(0, 9).toUpperCase()}
            <small>
              {stamp(Math.floor(p.at))} · {p.method}
            </small>
          </span>
          <b>{money(p.amount)}</b>
        </div>
      ))}
      <div className="pair">
        <span>Payment · {b.method}</span>
        <b>
          {collected > 0
            ? due
              ? 'Partial'
              : 'Paid'
            : b.status === 'Cancelled'
              ? 'Closed'
              : 'Unpaid'}
        </b>
      </div>
      <div className="pair"><span>Net received</span><b>{money(collected)}</b></div>
      <div className="pair invoiceBalance">
        <b>Balance due</b>
        <strong>{money(due)}</strong>
      </div>
      {b.status === 'Pending' && (
        <p>
          Staff approval pending. Contact the venue with your booking reference
          before travelling.
        </p>
      )}
      <div className="actions noPrint">
        <button className="dark" onClick={() => window.print()}>
          <Printer />
          Print / Save PDF
        </button>
        {demo ? <small>Practice only · WhatsApp sharing is disabled</small> : <>
        <a
          className="ghost"
          href={'https://wa.me/?text=' + encodeURIComponent(message)}
          target="_blank"
          rel="noreferrer"
        >
          <MessageCircle />
          Share via WhatsApp
        </a>
        {customerChat && <a className="ghost" href={'https://wa.me/' + customerChat + '?text=' + encodeURIComponent(message)} target="_blank" rel="noreferrer">Send to customer</a>}
        </>}
      </div>
    </div>
  )
}
export function EventLine({
  start,
  duration,
}: {
  start: number
  duration: number
}) {
  return (
    <p className="eventline">
      <Clock3 size={15} />
      {range(start, duration)} <MapPin size={15} />
      Samundri
    </p>
  )
}
