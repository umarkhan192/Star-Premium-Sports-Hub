import { useState } from 'react'
import {
  ArrowUpRight,
  ArrowRight,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Wallet,
  Banknote,
  CircleCheck,
  TicketCheck,
} from 'lucide-react'
import {
  type Booking,
  type View,
  stamp,
  money,
  paid,
  activities,
  range,
  clock,
  date,
  summary,
  groundDay,
  trend,
  midnight,
  today,
  timeNow,
} from '../lib/model'

export function BookingList({
  items,
  open,
  compact = false,
}: {
  items: Booking[]
  open: (id: string) => void
  compact?: boolean
}) {
  return (
    <div className={compact ? 'roster shortList' : 'roster'}>
      {items.map((b) => (
        <button key={b.id} className="listEntry" onClick={() => open(b.id)}>
          <span className={'avatar sport' + b.a}>
            {b.name.slice(0, 1).toUpperCase()}
          </span>
          <span className="client">
            <b>{b.name}</b>
            <small>
              {activities[b.a]}
              {b.a ? ' × ' + b.qty : ''}
              {!compact && <span> · {b.id}</span>}
            </small>
          </span>
          <span className="when">
            <b>{stamp(b.start)}</b>
            <small>{range(b.start, b.duration)}</small>
          </span>
          <span className={'badge ' + b.status}>{b.status}</span>
          <span className="value">
            <b>{money(b.total)}</b>
            <small>
              {b.status === 'Cancelled'
                ? 'Closed'
                : paid(b) === b.total
                  ? 'Paid'
                  : paid(b)
                    ? money(b.total - paid(b)) + ' due'
                    : 'Unpaid'}
            </small>
          </span>
          <ChevronRight size={16} />
        </button>
      ))}
    </div>
  )
}
type OverviewProps = {
  v: View
  book: (t?: number) => void
  go: (t: string, filter?: string, status?: string, id?: string) => void
}
function Earnings({ v, day }: { v: View; day: number }) {
  const [pinned, pin] = useState<number | null>(null)
  const [count, show] = useState(7),
    [field, setField] = useState<'sales' | 'net'>('net'),
    [active, inspect] = useState<number | null>(null)
  const data = trend(v, day, count)
  const values = data.map((x) => x[field])
  const top = Math.max(0, ...values),
    low = Math.min(0, ...values),
    span = top - low || 1
  const total = values.reduce((s, x) => s + x, 0)
  const chosen = data.find((x) => x.day === (active ?? pinned))
  const baseline = (100 * -low) / span
  return (
    <section className="panel earnings">
      <div className="panelHead">
        <h3>Revenue</h3>
        <select
          value={count}
          aria-label="Reporting period"
          onChange={(e) => {
            show(+e.target.value)
            inspect(null)
            pin(null)
          }}
        >
          <option value="7">Last 7 days</option>
          <option value="14">Last 14 days</option>
        </select>
      </div>
      <div className="chartControls">
        <div className="segments">
          {(['net', 'sales'] as const).map((k) => (
            <button
              key={k}
              aria-pressed={field === k}
              onClick={() => {
                setField(k)
                inspect(null)
                pin(null)
              }}
            >
              {k === 'net' ? 'Net collections' : 'Sales'}
            </button>
          ))}
        </div>
      </div>
      <div className="chartTotal" aria-live="polite">
        <strong>{money(chosen ? chosen[field] : total)}</strong>
        <small>
          {chosen
            ? stamp(chosen.day)
            : stamp(data[0].day).split(', ').at(-1) +
              ' – ' +
              stamp(day).split(', ').at(-1)}
        </small>
      </div>
      <div className="bars" onMouseLeave={() => inspect(null)}>
        {values.every((n) => !n) && (
          <span className="chartEmpty">
            {field === 'net'
              ? 'No net collections in this period'
              : 'No completed sales in this period'}
          </span>
        )}
        <i className="axis" style={{ bottom: baseline + '%' }} />
        {data.map((r, i) => (
          <button
            key={r.day}
            data-negative={r[field] < 0}
            aria-label={stamp(r.day) + ' ' + money(r[field])}
            aria-pressed={r.day === (chosen?.day ?? day)}
            onMouseEnter={() => inspect(r.day)}
            onFocus={() => inspect(r.day)}
            onBlur={() => inspect(null)}
            onClick={() => {
              pin(r.day === pinned ? null : r.day)
              inspect(null)
            }}
          >
            <i
              style={{
                height: (Math.abs(r[field]) * 100) / span + '%',
                bottom: baseline + (Math.min(0, r[field]) * 100) / span + '%',
              }}
            />
            <span>
              {count === 7 ? stamp(r.day).slice(0, 3) : date(r.day).slice(-2)}
            </span>
          </button>
        ))}
      </div>
      {chosen ? (
        <button
          className="chartHint"
          onClick={() => {
            inspect(null)
            pin(null)
          }}
        >
          See period total
          <ArrowRight size={13} />
        </button>
      ) : (
        <span className="chartHint">
          {field === 'net'
            ? 'Payments less refunds, by payment date'
            : 'Completed visits, by play date'}
        </span>
      )}
    </section>
  )
}
function Ground({ v, day, go, book }: OverviewProps & { day: number }) {
  const [offset, set] = useState(0),
    [focus, inspect] = useState<number | null>(null)
  const start = day + offset * 24
  const { timeline } = groundDay(v, start)
  const occupied = timeline.filter((x) => x.booking || x.event).length
  const now = timeNow(),
    left = timeline.filter((x) => !x.booking && !x.event && x.t >= now).length
  const move = (n: number) => {
    set(offset + n)
    inspect(null)
  }
  const label = (t: number) => clock(t).replace(' ', '')
  const highlight = timeline.find((x) => x.t === focus)
  return (
    <section className="panel ground">
      <div className="panelHead">
        <h3>Cricket ground</h3>
        <div className="arrows">
          <button
            aria-label="Previous day"
            disabled={offset <= -89}
            onClick={() => move(-1)}
          >
            <ChevronLeft />
          </button>
          <button onClick={() => move(-offset)} aria-label="Return to today">
            {!offset ? 'Today' : stamp(start).split(', ').at(-1)}
          </button>
          <button
            aria-label="Next day"
            disabled={offset >= 89}
            onClick={() => move(1)}
          >
            <ChevronRight />
          </button>
        </div>
      </div>
      <div className="util">
        <strong>
          {occupied}
          <em> / 24 hrs</em>
        </strong>
        <span>reserved</span>
        <small>{left} hrs available</small>
      </div>
      <div
        className="occupancyTrack"
        role="progressbar"
        aria-label="Reserved hours"
        aria-valuemin={0}
        aria-valuemax={24}
        aria-valuenow={occupied}
      >
        <i style={{ width: `${(occupied / 24) * 100}%` }} />
      </div>
      <div className="hourBoard">
        {timeline.map(({ t, booking: b, event: g }) => {
          const text = b
            ? b.name + ' · ' + b.status
            : g
              ? g.title
              : t < now
                ? 'Past hour'
                : 'Available'
          const disabled = !b && !g && t < now
          return (
            <button
              key={t}
              aria-label={clock(t) + ' · ' + text}
              title={clock(t) + ' · ' + text}
              className={
                b ? 'used' : g ? 'blocked' : disabled ? 'past' : 'free'
              }
              disabled={disabled}
              onFocus={() => inspect(t)}
              onBlur={() => inspect(null)}
              onMouseEnter={() => inspect(t)}
              onMouseLeave={() => inspect(null)}
              onClick={() =>
                b ? go('Bookings', '', '', b.id) : g ? go('Events') : book(t)
              }
            >
              {label(t)}
            </button>
          )
        })}
      </div>
      <div className="key">
        <span>Open</span>
        <span>Booked</span>
        <span>Event</span>
        <span>Past</span>
      </div>
      <small className="groundHelp">
        {highlight
          ? clock(highlight.t) +
            ' · ' +
            (highlight.booking?.name ||
              highlight.event?.title ||
              (highlight.t < now ? 'Past hour' : 'New booking'))
          : 'Choose an open hour to start a booking.'}
      </small>
    </section>
  )
}
export default function Overview(props: OverviewProps) {
  const { v, go } = props
  const [reportDay, setReportDay] = useState(today)
  const d = midnight(today()),
    report = midnight(reportDay),
    stats = summary(v, report, report + 24)
  const pending = v.bookings
    .filter((b) => b.status === 'Pending')
    .sort((a, b) => a.start - b.start)
  const upcoming = v.bookings
    .filter((x) => x.status === 'Confirmed' && x.start + x.duration > timeNow())
    .sort((a, b) => a.start - b.start)
  const [queue, choose] = useState('auto')
  const wait = queue === 'auto' ? !!pending.length : queue === 'requests'
  const list = wait ? pending : upcoming
  const completed = stats.bookings.filter(
    (x) => x.status === 'Completed',
  ).length
  const metrics = [
    {
      title: 'Net collections',
      value: money(stats.net),
      hint: 'Received less refunds',
      icon: Wallet,
      click: () => go('Accounts', reportDay),
    },
    {
      title: 'Sales',
      value: money(stats.sales),
      hint: completed + ' completed visit' + (completed === 1 ? '' : 's'),
      icon: Banknote,
      click: () => go('Accounts', reportDay),
    },
    {
      title: 'Bookings',
      value: stats.bookings.length,
      hint: 'Scheduled for selected date',
      icon: CalendarDays,
      click: () => go('Bookings', reportDay, 'Active'),
    },
    {
      title: 'Balance due',
      value: money(stats.due),
      hint: 'Includes pending visits',
      icon: TicketCheck,
      click: () => go('Bookings', reportDay, 'Unpaid'),
    },
  ]
  return (
    <div className="ownerOverview">
      <section className="ownerHero">
        <div>
          <span className="eyebrow">
            {upcoming[0] && upcoming[0].start <= timeNow()
              ? 'In progress'
              : 'Next confirmed session'}
          </span>
          <h3>
            {upcoming.length
              ? activities[upcoming[0].a] +
                ' · ' +
                range(upcoming[0].start, upcoming[0].duration)
              : 'No upcoming sessions'}
          </h3>
          <p>
            {upcoming.length
              ? stamp(upcoming[0].start, true) + ' · ' + upcoming[0].id
              : 'Confirmed bookings will appear here.'}
          </p>
        </div>
        <button
          className="heroAction"
          onClick={() =>
            go(
              'Bookings',
              '',
              upcoming.length ? '' : 'Pending',
              upcoming[0]?.id,
            )
          }
        >
          {upcoming.length ? 'Open booking' : 'Review requests'}{' '}
          <ArrowUpRight size={17} />
        </button>
      </section>
      <div className="reportTools">
        <h3>Daily figures</h3>
        <div>
          <button
            disabled={reportDay <= '1900-01-01'}
            aria-label="Previous reporting day"
            onClick={() => setReportDay(date(report - 24))}
          >
            <ChevronLeft size={17} />
          </button>
          <input
            type="date"
            aria-label="Reporting date"
            value={reportDay}
            min="1900-01-01"
            max="9999-12-31"
            onChange={(e) =>
              setReportDay(
                e.target.validity.valid && e.target.value
                  ? e.target.value
                  : today(),
              )
            }
          />
          <button
            disabled={reportDay >= '9999-12-31'}
            aria-label="Next reporting day"
            onClick={() => setReportDay(date(report + 24))}
          >
            <ChevronRight size={17} />
          </button>
          <button onClick={() => setReportDay(today())}>Today</button>
        </div>
      </div>
      <div className="numbers">
        {metrics.map(({ title, value, hint, icon: Icon, click }) => (
          <button key={title} onClick={click}>
            <span>
              <Icon />
              {title}
              <ArrowUpRight />
            </span>
            <strong>{value}</strong>
            <small>{hint}</small>
          </button>
        ))}
      </div>
      {pending.length > 0 && (
        <button
          className="reviewNow"
          onClick={() => go('Bookings', '', 'Pending')}
        >
          <span>{pending.length}</span> Booking request
          {pending.length === 1 ? '' : 's'} awaiting approval{' '}
          <ArrowRight size={16} />
        </button>
      )}
      <div className="insights">
        <Earnings v={v} day={d} />
        <Ground {...props} day={d} />
      </div>
      <section className="panel queue">
        <div className="panelHead">
          <div className="switchList">
            <button aria-pressed={wait} onClick={() => choose('requests')}>
              Requests <b>{pending.length}</b>
            </button>
            <button aria-pressed={!wait} onClick={() => choose('upcoming')}>
              Upcoming <b>{upcoming.length}</b>
            </button>
          </div>
          <button
            className="textButton"
            onClick={() => go('Bookings', '', wait ? 'Pending' : 'Upcoming')}
          >
            View all <ArrowRight />
          </button>
        </div>
        {list.length ? (
          <BookingList
            items={list.slice(0, 4)}
            open={(id) => go('Bookings', '', '', id)}
            compact
          />
        ) : (
          <div className="blank">
            <CircleCheck />
            <div>
              <b>{wait ? 'All caught up' : 'No upcoming visits'}</b>
              <small>
                {wait
                  ? 'New requests will appear here for approval.'
                  : 'Confirmed bookings will appear here.'}
              </small>
            </div>
          </div>
        )}
      </section>
    </div>
  )
}
