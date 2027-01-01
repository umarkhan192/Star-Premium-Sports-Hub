import PhoneAlerts from './phoneAlerts'
import Calendar7 from './calendar7'
import { useState, useRef } from 'react'
import {
  Bell,
  GraduationCap,
  LogOut,
  Plus,
  ArrowLeft,
  Download,
  LayoutDashboard,
  CalendarDays,
  Trophy,
  ChartNoAxesCombined,
  Settings2,
  ArrowUpRight,
  RefreshCw,
  Search,
  CalendarSearch,
  X,
  House,
  UserRound,
} from 'lucide-react'
import {
  uid,
  discount,
  type Booking,
  type FormDataMap,
  type View,
  summary,
  methods,
  activities,
  clock,
  money,
  range,
  paid,
  midnight,
  today,
  timeNow,
  stamp,
  hours,
  date,
} from '../lib/model'
import { StaffReward } from './membership'
import Overview, { BookingList } from './overview'
import { Logo, Method, Slip, EventLine } from './shared'
type Props = {
  practice?: {
    tab: string
    selected?: string
    guide: React.ReactNode
    alerts: React.ReactNode
    done: (action:string)=>void
  }
  fromAlert: boolean
  unread: string[]
  dismiss: (id?: string) => void
  view: View
  send: (f: FormDataMap, done?: (b?: Booking) => void) => Promise<void>
  busy: boolean
  error: string
  exit: () => void
  book: (t?: number) => void
  close: () => void
  sync: string
  refresh: () => void
  clearError: () => void
  demo: boolean
}
const fields = (e: React.FormEvent<HTMLFormElement>) => {
  e.preventDefault()
  return Object.fromEntries(new FormData(e.currentTarget)) as Record<
    string,
    string
  >
}
export default function Staff({
  view: v,
  practice,
  send,
  busy,
  error,
  exit,
  book,
  close,
  sync,
  refresh,
  clearError,
  demo,
  fromAlert,
  unread,
  dismiss,
}: Props) {
  const content = useRef<HTMLDivElement>(null)
  const [status, statusOf] = useState(''),
    [limit, showMore] = useState(20)
  const [tab, switchTo] = useState(
      practice?.tab ?? (fromAlert || v.role === 'cashier' ? 'Bookings' : 'Overview'),
    ),
    [id, pick] = useState(practice?.selected || ''),
    [query, search] = useState(''),
    [filter, setFilter] = useState(''),
    [notice, note] = useState('')
  const [from, setFrom] = useState(today),
    [to, setTo] = useState(today)
  const b = v.bookings.find((x) => x.id === id),
    c = v.settings,
    owner = v.role === 'owner',
    manager = v.role !== 'cashier'
  const stats = summary(v, midnight(from), midnight(to) + 24)
  const collected = methods.map((m) =>
    stats.payments.reduce((s, p) => s + (m === p.method ? p.amount : 0), 0),
  )
  const cards = [
    ['Completed sales', stats.sales],
    ['Net collections', stats.net],
    ['Unpaid balances', stats.due],
    ['Expenses', stats.costs],
    ['Sales less expenses', stats.sales - stats.costs],
    ['Net cash movement', stats.cash],
  ]
  const inbox = useRef<HTMLDialogElement>(null)
  const [viewingAlerts, setViewingAlerts] = useState(false)
  const [sport, setSport] = useState(-1)
  const rows =
    tab !== 'Bookings'
      ? []
      : v.bookings.filter(
          (x) =>
            (sport < 0 || x.a === sport) &&
            (!filter || date(x.start) === filter) &&
            (!status ||
              (status === 'Unpaid'
                ? x.status !== 'Cancelled' && paid(x) < x.total
                : status === 'Active'
                  ? x.status !== 'Cancelled'
                  : status === 'Upcoming'
                    ? x.status === 'Confirmed' &&
                      x.start + x.duration > timeNow()
                    : x.status === status)) &&
            [x.name, x.phone, x.id, x.status, x.memberId]
              .join(' ')
              .toLowerCase()
              .includes(query.trim().toLowerCase()),
        )
  if (status === 'Upcoming' || filter || status === 'Pending')
    rows.sort((a, b) => a.start - b.start)
  const unreadSet = new Set(unread)
  const notifications = v.bookings.filter(
    (x, index) => index < 10 || unreadSet.has(x.id),
  )
  const pending = v.bookings.filter((x) => x.status === 'Pending').length
  function resetView() {
    note('')
    clearError()
    content.current?.scrollTo({ top: 0, behavior: 'instant' })
  }
  function go(t: string, d = '', s = '', ref = '') {
    resetView()
    setSport(-1)
    switchTo(t)
    pick(ref)
    search('')
    statusOf(s)
    setFilter(d)
    showMore(20)
    if (t === 'Accounts') {
      setFrom(d || today())
      setTo(d || today())
    }
  }
  function detail(ref: string) {
    resetView()
    pick(ref)
  }
  const nav = [
    ...(manager ? [{ name: 'Overview', icon: LayoutDashboard }] : []),
    { name: 'Bookings', icon: CalendarDays },
    ...(manager
      ? [
          { name: 'Events', icon: Trophy },
          { name: 'Accounts', icon: ChartNoAxesCombined },
        ]
      : []),
    ...(owner ? [{ name: 'Settings', icon: Settings2 }] : []),
  ]
  const invalidDates = !from || !to || from > to
  const filtered = status || query || filter || sport >= 0
  const [updating, spinning] = useState(false)

  const change = (f: FormDataMap, msg: string, done?: () => void) => {
    note('')
    send(f, () => {
      note(msg)
      content.current?.scrollTo({ top: 0, behavior: 'instant' })
      done?.()
    })
  }
  const exportReport = () => {
    const records = [
      ['From', from],
      ['To', to],
      ...cards,
      ...methods.map((m, i) => [m, collected[i]]),
      [
        'Booking reference',
        'Activity',
        'Service date',
        'Start',
        'Status',
        'Value',
        'Collected',
        'Member discount',
        'Points earned',
      ],
    ]
    const csv = [
      ...records,
      ...stats.bookings.map((x) => [
        x.id,
        activities[x.a],
        date(x.start),
        clock(x.start),
        x.status,
        x.total,
        paid(x),
        discount(x),
        x.earnedAt != null ? 10 : 0,
      ]),
    ]
      .map((row) => row.join(','))
      .join('\r\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
    a.download = (demo ? 'DEMO-star-' : 'star-') + from + '-' + to + '.csv'
    a.click()
    practice?.done('report')
    setTimeout(() => URL.revokeObjectURL(a.href), 3000)
  }
  return (
    <div className={'desk ' + v.role} onChange={practice ? e => {
      if((e.target as Element).closest('.invoiceFormat'))practice.done('receipt')
    } : undefined} onClick={practice ? e=>{
      if((e.target as Element).closest('.calendar7 [aria-pressed]'))practice.done('week')
      if((e.target as Element).closest('.ownerOverview button'))practice.done('overview')
    } : undefined}>
      <dialog
        ref={inbox}
        onClose={() => setViewingAlerts(false)}
        className="staffInbox noPrint"
        aria-label="Booking notifications"
      >
        <div className="inboxHead">
          <h3>Booking notifications</h3>
          <button
            type="button"
            aria-label="Close notifications"
            onClick={() => inbox.current?.close()}
          >
            <X size={20} />
          </button>
        </div>
        {practice?.alerts}
        {!demo && <PhoneAlerts role={v.role} visible={viewingAlerts} />}
        <div className="inboxActions">
          <button
            onClick={() => {
              inbox.current?.close()
              go('Bookings', '', 'Pending')
            }}
          >
            Pending ({pending})
          </button>
          <button disabled={!unread.length} onClick={() => dismiss()}>
            Mark all as read
          </button>
        </div>
        <div className="inboxRows">
          {!v.bookings.length && <p>No bookings yet.</p>}
          {notifications.map((x) => (
            <button
              key={x.id}
              className={unreadSet.has(x.id) ? 'unread' : ''}
              onClick={() => {
                inbox.current?.close()
                dismiss(x.id)
                go('Bookings', '', '', x.id)
              }}
            >
              <b>
                {activities[x.a]} · {x.status}
              </b>
              <span>
                {stamp(x.start)} · {range(x.start, x.duration)}
              </span>
              <small>
                {x.id} · {money(x.total)}
              </small>
              <ArrowUpRight size={18} />
            </button>
          ))}
        </div>
        <button
          className="primary full"
          onClick={() => {
            inbox.current?.close()
            go('Bookings')
          }}
        >
          All bookings
        </button>
      </dialog>
      <div className="rail noPrint">
        <button
          aria-label="Back to website"
          className="railLogo"
          onClick={close}
        >
          <Logo />
        </button>
        <small>Management</small>
        <div
          role="navigation"
          aria-label="Staff navigation"
          className="railLinks"
        >
          {nav.map(({ name, icon: Icon }) => (
            <button
              key={name}
              aria-current={tab === name ? 'page' : undefined}
              onClick={() => go(name)}
            >
              <Icon />
              {name}
              {name === 'Bookings' && pending > 0 && <b>{pending}</b>}
            </button>
          ))}
        </div>
        <button className="toSite" onClick={close}>
          <ArrowUpRight />
          View website
        </button>
        <div className="who">
          <span>
            <UserRound />
          </span>
          <div>
            <b>{v.role}</b>
            <small>{demo ? 'Demo account' : 'Samundri'}</small>
          </div>
          <button
            aria-label="Sign out"
            title="Sign out"
            onClick={() => send({ action: 'logout' }, exit)}
          >
            <LogOut />
          </button>
        </div>
      </div>
      <div className="deskScroll" ref={content}>
        <div className="deskTop noPrint">
          <div>
            <button
              onClick={close}
              aria-label="View website"
              className="miniLogo"
            >
              <Logo />
            </button>
            <strong>{v.role} dashboard</strong>
            <span className={sync === 'ok' ? 'pulse' : 'pulse lost'}>
              <i />
              {demo ? 'Demo' : sync === 'ok' ? 'Live' : 'Offline'}
            </span>
          </div>
          <div>
            <button
              type="button"
              className="alertBell"
              aria-label={'Booking notifications, ' + unread.length + ' unread'}
              onClick={() => { setViewingAlerts(true); inbox.current?.showModal() }}
            >
              <Bell size={19} />
              {unread.length > 0 && (
                <b>{unread.length > 9 ? '9+' : unread.length}</b>
              )}
            </button>
            <button
              className="refresh"
              onClick={async () => {
                spinning(true)
                await refresh()
                setTimeout(() => spinning(false), 400)
              }}
              aria-label="Refresh dashboard"
            >
              <RefreshCw className={updating ? 'spin' : ''} />
            </button>
            <button
              className="backHome"
              title="View website"
              aria-label="Website"
              onClick={close}
            >
              <House />
              <span>Website</span>
            </button>
            <button
              className="mobileOut"
              aria-label="Sign out"
              onClick={() => send({ action: 'logout' }, exit)}
            >
              <LogOut />
            </button>
          </div>
        </div>
        <div className="staff">
          {practice?.guide}
          {!demo && <a className="staffPracticeLink noPrint" href={'/staff-demo?role='+v.role}>
            <GraduationCap size={18}/> Staff demo <ArrowUpRight size={15}/>
          </a>}
          <div className="titleRow noPrint">
            <div>
              <h2>{b ? 'Booking details' : tab}</h2>
              <small>
                {stamp(midnight(today()), true)} · PKT
                {demo ? ' · Sample data' : ''}
              </small>
            </div>
            {!b && (
              <button className="primary" onClick={() => book()}>
                <Plus size={18} />
                New booking
              </button>
            )}
          </div>
          {sync === 'offline' && (
            <p role="alert" className="alert">
              Showing the last available data. Refresh to reconnect.
            </p>
          )}
          {error ? (
            <p role="alert" className="alert feedback">
              {error}
            </p>
          ) : notice ? (
            <p role="status" className="notice feedback">
              {notice}
            </p>
          ) : null}
          {tab === 'Overview' && manager && (
            <Overview v={v} go={go} book={book} />
          )}
          {tab === 'Bookings' && !b && (
            <>
              {!manager && (
                <section
                  className="counter8 noPrint"
                  aria-label="Cashier quick actions"
                >
                  <header>
                    <div>
                      <small>FRONT DESK</small>
                      <h3>{stamp(midnight(today()))}</h3>
                      <p>
                        {pending
                          ? pending + ' pending · Review the booking queue'
                          : 'No pending requests'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => go('Bookings', '', 'Unpaid')}
                    >
                      View balances <ArrowUpRight size={17} />
                    </button>
                  </header>
                  <div className="counter8Metrics">
                    <button
                      type="button"
                      onClick={() => go('Bookings', today(), 'Active')}
                    >
                      <span>Today's active bookings</span>
                      <strong>
                        {
                          v.bookings.filter(
                            (x) =>
                              date(x.start) === today() &&
                              x.status !== 'Cancelled',
                          ).length
                        }
                      </strong>
                    </button>
                    <button
                      type="button"
                      onClick={() => go('Bookings', '', 'Pending')}
                    >
                      <span>Pending requests</span>
                      <strong>{pending}</strong>
                    </button>
                    <button
                      type="button"
                      onClick={() => go('Bookings', '', 'Unpaid')}
                    >
                      <span>Bookings with balance due</span>
                      <strong>
                        {
                          v.bookings.filter(
                            (x) =>
                              x.status !== 'Cancelled' && paid(x) < x.total,
                          ).length
                        }
                      </strong>
                    </button>
                  </div>
                  <div className="counter8Actions">
                    <button
                      type="button"
                      onClick={() => go('Bookings', '', 'Upcoming')}
                    >
                      Upcoming matches <ArrowUpRight size={16} />
                    </button>
                    <button type="button" onClick={() => go('Bookings')}>
                      All bookings <ArrowUpRight size={16} />
                    </button>
                  </div>
                </section>
              )}
              <Calendar7 v={v} book={book} open={detail} />
              <section className="panel ledger">
                <div className="tools">
                  <label className="search">
                    <Search />
                    <input
                      type="search"
                      value={query}
                      aria-label="Search bookings"
                      placeholder="Name, phone or ID"
                      onChange={(e) => {
                        search(e.target.value)
                        if (e.target.value.trim()) practice?.done('search')
                        showMore(20)
                      }}
                    />
                  </label>
                  <input
                    type="date"
                    aria-label="Filter date"
                    value={filter}
                    onChange={(e) => {
                      setFilter(e.target.value)
                      showMore(20)
                    }}
                  />
                  <select
                    value={status}
                    aria-label="Booking status"
                    onChange={(e) => {
                      statusOf(e.target.value)
                      showMore(20)
                    }}
                  >
                    <option value="">All statuses</option>
                    {[
                      'Pending',
                      'Confirmed',
                      'Completed',
                      'Cancelled',
                      'Upcoming',
                      'Active',
                      'Unpaid',
                    ].map((x) => (
                      <option key={x} value={x}>
                        {x === 'Active'
                          ? 'Not cancelled'
                          : x === 'Unpaid'
                            ? 'Balance due'
                            : x}
                      </option>
                    ))}
                  </select>
                </div>
                <div
                  className="sportFilter"
                  role="group"
                  aria-label="Filter by activity"
                >
                  {['All activities', ...activities].map((name, i) => (
                    <button
                      key={name}
                      aria-pressed={sport === i - 1}
                      onClick={() => {
                        setSport(i - 1)
                        showMore(20)
                      }}
                    >
                      {name}
                    </button>
                  ))}
                </div>
                <div className="quickFilter">
                  <button
                    aria-pressed={filter === today()}
                    onClick={() => {
                      setFilter(filter === today() ? '' : today())
                      showMore(20)
                    }}
                  >
                    Today
                  </button>
                  <button
                    aria-pressed={status === 'Pending'}
                    onClick={() => {
                      statusOf(status === 'Pending' ? '' : 'Pending')
                      showMore(20)
                    }}
                  >
                    Pending · {pending}
                  </button>
                  {filtered && (
                    <button onClick={() => go('Bookings')}>
                      Clear <X size={13} />
                    </button>
                  )}
                  <small>
                    {rows.length} result{rows.length !== 1 ? 's' : ''}
                  </small>
                </div>
                {rows.length ? (
                  <BookingList items={rows.slice(0, limit)} open={detail} />
                ) : (
                  <div className="blank">
                    <CalendarSearch />
                    <div>
                      <b>No bookings found</b>
                      <small>
                        {filtered
                          ? 'Try a different date or clear the filters.'
                          : 'Start a counter booking or wait for a guest request.'}
                      </small>
                    </div>
                  </div>
                )}
                {rows.length > limit && (
                  <button
                    className="ghost more"
                    onClick={() => showMore(limit + 20)}
                  >
                    Show more
                  </button>
                )}
              </section>
            </>
          )}
          {tab === 'Bookings' && b && (
            <>
              <button
                className="textButton noPrint"
                onClick={() => {
                  detail('')
                }}
              >
                <ArrowLeft />
                All bookings
              </button>
              <div className="staffDetail">
                <Slip b={b} demo={demo} />
                <div className="noPrint manage panel">
                  <div className="panelHead">
                    <h3>
                      {activities[b.a]}
                      {b.a > 0 ? ' × ' + b.qty : ''}
                    </h3>
                    <span className={'badge ' + b.status}>{b.status}</span>
                  </div>
                  <p>
                    {stamp(b.start, true)}
                    <br />
                    {range(b.start, b.duration)} · {b.duration} hr
                  </p>
                  <div className="pair">
                    <span>Booking total</span>
                    <b>{money(b.total)}</b>
                  </div>
                  <div className="pair">
                    <span>Balance due</span>
                    <b>
                      {money(b.status === 'Cancelled' ? 0 : b.total - paid(b))}
                    </b>
                  </div>
                  <p>
                    {b.name} · {demo ? b.phone : <a href={'tel:' + b.phone}>{b.phone}</a>}
                    <br />
                    Booked by {b.by}
                  </p>
                  {manager &&
                    ['Pending', 'Confirmed'].includes(b.status) &&
                    b.start >= timeNow() && (
                      <form
                        key={b.id + ':' + b.start}
                        onSubmit={(e) => {
                          const f = fields(e)
                          if (
                            confirm(
                              'Move this booking while keeping its original price and payments?',
                            )
                          )
                            change(
                              {
                                action: 'reschedule',
                                id: b.id,
                                start: midnight(f.day) + Number(f.hour),
                              },
                              'Booking rescheduled',
                            )
                        }}
                      >
                        <h3>Reschedule booking</h3>
                        <p>
                          Original duration, price and payments stay unchanged.
                        </p>
                        <label>
                          New date{' '}
                          <input
                            type="date"
                            name="day"
                            min={today()}
                            defaultValue={date(b.start)}
                            required
                          />
                        </label>
                        <label>
                          Start hour{' '}
                          <select name="hour" defaultValue={b.start % 24}>
                            {Array.from({ length: 24 }, (_, h) => (
                              <option key={h} value={h}>
                                {clock(h)}
                              </option>
                            ))}
                          </select>
                        </label>
                        <button className="ghost" disabled={busy}>
                          Move booking
                        </button>
                      </form>
                    )}
                  <section>
                    <h3>Customer booking history</h3>
                    <BookingList
                      items={v.bookings
                        .filter(
                          (x) =>
                            x.id !== b.id &&
                            (b.memberId
                              ? x.memberId === b.memberId
                              : x.phone === b.phone),
                        )
                        .slice(0, 10)}
                      open={detail}
                      compact
                    />
                  </section>
                  <StaffReward
                    b={b}
                    v={v}
                    busy={busy}
                    apply={() =>
                      change(
                        { action: 'redeem', id },
                        '100 points redeemed. Rs. 100 deducted.',
                      )
                    }
                  />
                  <div className="actions">
                    {manager && b.status === 'Pending' && (
                      <button
                        className="dark"
                        disabled={busy}
                        data-practice="confirm"
                        onClick={() =>
                          change({ action: 'confirm', id }, 'Booking approved')
                        }
                      >
                        Approve
                      </button>
                    )}
                    {b.status === 'Confirmed' && b.start <= timeNow() && (
                      <button
                        className="dark"
                        disabled={busy}
                        data-practice="complete"
                        onClick={() =>
                          change(
                            { action: 'complete', id },
                            'Service completed',
                          )
                        }
                      >
                        Complete visit
                      </button>
                    )}
                    {manager && ['Pending', 'Confirmed'].includes(b.status) && (
                      <button
                        className="ghost"
                        disabled={busy}
                        data-practice="cancel"
                        onClick={() => {
                          if (
                            confirm('Cancel this booking and release its slot?')
                          )
                            change(
                              { action: 'cancel', id },
                              'Booking cancelled',
                            )
                        }}
                      >
                        Cancel booking
                      </button>
                    )}
                  </div>
                  {b.status === 'Pending' && !manager && (
                    <p>Ask an admin to approve this request first.</p>
                  )}
                  {['Confirmed', 'Completed'].includes(b.status) && (
                    <>
                      {[false, true].map(
                        (refund) =>
                          (refund
                            ? owner && b.status !== 'Completed' && paid(b) > 0
                            : b.total > paid(b)) && (
                            <form
                              className="mini"
                              data-practice={refund ? 'refund' : 'payment'}
                              key={String(refund) + paid(b) + '-' + b.total}
                              onSubmit={(e) => {
                                const f = fields(e)
                                if (
                                  confirm(
                                    refund
                                      ? 'Have you returned the money to this customer?'
                                      : 'Have you verified that the funds were received?',
                                  )
                                )
                                  change(
                                    {
                                      ...f,
                                      action: 'payment',
                                      id,
                                      tx: uid(),
                                      amount: +f.amount,
                                      refund,
                                    },
                                    refund
                                      ? 'Refund recorded'
                                      : 'Payment recorded',
                                  )
                              }}
                            >
                              <h3>
                                {refund
                                  ? 'Record refund'
                                  : 'Record verified payment'}
                              </h3>
                              <label>
                                Amount in Rs.
                                <input
                                  type="number"
                                  name="amount"
                                  min={1}
                                  required
                                  defaultValue={
                                    refund ? paid(b) : b.total - paid(b)
                                  }
                                />
                              </label>
                              <Method value={b.method} />
                              <label>
                                {refund
                                  ? 'Reason'
                                  : 'Transaction reference (optional for cash)'}
                                <input
                                  required={refund}
                                  name="reference"
                                  maxLength={90}
                                />
                              </label>
                              <button className="primary full" disabled={busy}>
                                {refund ? 'Record refund' : 'Record payment'}
                              </button>
                            </form>
                          ),
                      )}
                    </>
                  )}
                </div>
              </div>
            </>
          )}
          {tab === 'Events' && manager && (
            <div className="eventManage">
              <form
                className="mini panel"
                onSubmit={(e) => {
                  const f = fields(e),
                    form = e.currentTarget
                  change(
                    {
                      action: 'publish',
                      title: f.title,
                      kind: f.kind,
                      detail: f.detail,
                      start: midnight(f.day) + Number(f.time),
                      duration: Number(f.duration),
                      block: f.block === 'on',
                    },
                    demo ? 'Event saved in practice only.' : 'Published on the homepage.',
                    () => form.reset(),
                  )
                }}
              >
                <h3>New event</h3>
                <div className="actions">
                  <label>
                    Type
                    <select name="kind">
                      <option>Tournament</option>
                      <option>Event</option>
                    </select>
                  </label>
                  <label>
                    Title
                    <input
                      name="title"
                      maxLength={72}
                      required
                      placeholder="Event name"
                    />
                  </label>
                </div>
                <div className="actions">
                  <label>
                    Date
                    <input
                      name="day"
                      type="date"
                      min={today()}
                      defaultValue={date(midnight(today()) + 24)}
                      required
                    />
                  </label>
                  <label>
                    Start (PKT)
                    <select name="time" defaultValue="18">
                      {hours(0, 24).map((t) => (
                        <option key={t} value={t}>
                          {clock(t)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Hours
                    <input
                      name="duration"
                      type="number"
                      min={1}
                      max={24}
                      defaultValue={3}
                      required
                    />
                  </label>
                </div>
                <label>
                  Details
                  <textarea
                    name="detail"
                    maxLength={350}
                    placeholder="Format, prizes and registration details"
                  />
                </label>
                <label className="check">
                  <input name="block" type="checkbox" defaultChecked />
                  Reserve cricket ground during this event
                </label>
                <button className="primary" disabled={busy}>
                  Publish event
                </button>
              </form>
              <section className="panel published">
                <h3>Published events</h3>
                {!v.games.length && (
                  <p>New events will appear here and on the website.</p>
                )}
                {v.games
                  .slice()
                  .sort((a, b) => b.start - a.start)
                  .map((g) => (
                    <div key={g.id} className="pair">
                      <div>
                        <b>
                          {g.title} · {stamp(g.start, true)}
                        </b>
                        <EventLine {...g} />
                        <small>
                          {g.start + g.duration <= timeNow()
                            ? 'Ended'
                            : g.block
                              ? 'Ground reserved'
                              : 'Announcement only'}
                        </small>
                      </div>
                      <button
                        className="ghost"
                        onClick={() => {
                          if (
                            confirm(
                              'Remove this event from the site and release its hours?',
                            )
                          )
                            change(
                              { action: 'unpublish', id: g.id },
                              'Event removed',
                            )
                        }}
                      >
                        Remove
                      </button>
                    </div>
                  ))}
              </section>
            </div>
          )}
          {tab === 'Accounts' && manager && (
            <div className="accounts">
              <div className="panel actions rangeActions">
                <label>
                  From
                  <input
                    type="date"
                    value={from}
                    max={to}
                    onChange={(e) => {
                      if (e.target.value) setFrom(e.target.value)
                    }}
                  />
                </label>
                <label>
                  To
                  <input
                    type="date"
                    value={to}
                    min={from}
                    onChange={(e) => {
                      if (e.target.value) setTo(e.target.value)
                    }}
                  />
                </label>
                <button
                  className="ghost"
                  disabled={invalidDates}
                  onClick={exportReport}
                >
                  <Download />
                  Export CSV
                </button>
              </div>
              <div className="quickFilter reports">
                {[1, 7, 14, 30].map((n) => (
                  <button
                    key={n}
                    aria-pressed={
                      to === today() &&
                      from === date(midnight(today()) - (n - 1) * 24)
                    }
                    onClick={() => {
                      setFrom(date(midnight(today()) - (n - 1) * 24))
                      setTo(today())
                    }}
                  >
                    {n === 1 ? 'Today' : 'Last ' + n + ' days'}
                  </button>
                ))}
              </div>
              {invalidDates ? (
                <p role="alert" className="alert">
                  Choose an end date on or after the start date.
                </p>
              ) : (
                <>
                  <div className="cards">
                    {cards.map(([name, n]) => (
                      <div key={name}>
                        <small>{name}</small>
                        <b>{money(+n)}</b>
                      </div>
                    ))}
                  </div>
                  <p>
                    Sales and balances use the booking date of play. Collections
                    and expenses use the day money moved. Sales less expenses is
                    an estimate.
                  </p>
                  <p>
                    Member discounts on completed sales ·{' '}
                    {money(
                      stats.bookings
                        .filter((x) => x.status === 'Completed')
                        .reduce((s, x) => s + discount(x), 0),
                    )}
                  </p>
                  <div className="moneySplit">
                    <section className="panel">
                      <h3>Net collections by method</h3>
                      {methods.map((m, i) => (
                        <div className="pair" key={m}>
                          <span>{m}</span>
                          <b>{money(collected[i])}</b>
                        </div>
                      ))}
                    </section>
                    <section className="panel">
                      <h3>Sales by activity</h3>
                      {activities.map((name, i) => (
                        <div className="pair" key={name}>
                          <span>{name}</span>
                          <b>
                            {money(
                              stats.bookings
                                .filter(
                                  (b) => b.a === i && b.status === 'Completed',
                                )
                                .reduce((s, b) => s + b.total, 0),
                            )}
                          </b>
                        </div>
                      ))}
                    </section>
                  </div>
                </>
              )}
              <div className="moneySplit">
                <section className="panel">
                  <form
                    className="mini"
                    onSubmit={(e) => {
                      const f = fields(e),
                        form = e.currentTarget
                      change(
                        { ...f, action: 'expense', amount: +f.amount },
                        'Expense recorded for today.',
                        () => form.reset(),
                      )
                    }}
                  >
                    <h3>Record today’s expense</h3>
                    <div className="actions">
                      <label>
                        Expense
                        <input name="title" required maxLength={80} />
                      </label>
                      <label>
                        Amount in Rs.
                        <input required type="number" name="amount" min="1" />
                      </label>
                      <Method />
                    </div>
                    <button className="dark" disabled={busy}>
                      Record expense
                    </button>
                  </form>
                  <h4>Expenses in date range</h4>
                  {!stats.expenses.length && (
                    <small>No expenses recorded.</small>
                  )}
                  {stats.expenses.map((x, i) => (
                    <div key={i} className="pair">
                      <span>
                        {x.title}
                        <small>
                          {stamp(Math.floor(x.at))} · {x.method} · {x.by}
                        </small>
                      </span>
                      <b>{money(x.amount)}</b>
                    </div>
                  ))}
                </section>
                <section className="panel">
                  <form
                    className="mini"
                    onSubmit={(e) => {
                      const f = fields(e),
                        form = e.currentTarget
                      change(
                        {
                          action: 'count',
                          opening: +f.opening,
                          counted: +f.counted,
                          note: f.note,
                        },
                        'Cash count saved for today.',
                        () => form.reset(),
                      )
                    }}
                  >
                    <h3>Today’s cash closing</h3>
                    <small>
                      Opening cash plus cash received, less cash expenses and
                      cash refunds. Each count saves a separate snapshot.
                    </small>
                    <div className="actions">
                      <label>
                        Opening float
                        <input type="number" min={0} name="opening" required />
                      </label>
                      <label>
                        Counted cash
                        <input name="counted" type="number" min={0} required />
                      </label>
                    </div>
                    <label>
                      Explanation if amounts differ
                      <input type="text" name="note" maxLength={160} />
                    </label>
                    <button className="dark" disabled={busy}>
                      Save count
                    </button>
                  </form>
                  <h4>Counts in date range</h4>
                  {!stats.counts.length && <small>No counts recorded.</small>}
                  {stats.counts.map((x, i) => (
                    <div key={i} className="pair">
                      <span>
                        {stamp(Math.floor(x.at))} · {x.by}
                        <small>
                          Expected {money(x.expected)} · Counted{' '}
                          {money(x.counted)}
                        </small>
                        <small>{x.note}</small>
                      </span>
                      <b>
                        {money(Math.abs(x.counted - x.expected))}{' '}
                        {x.counted < x.expected
                          ? 'short'
                          : x.counted > x.expected
                            ? 'over'
                            : 'difference'}
                      </b>
                    </div>
                  ))}
                </section>
              </div>
            </div>
          )}
          {tab === 'Settings' && owner && (
            <form
              className="panel config"
              onSubmit={(e) => {
                const f = fields(e)
                change(
                  {
                    action: 'config',
                    day: +f.day,
                    night: +f.night,
                    slides: +f.slides,
                    jumping: +f.jumping,
                    dayAt: +f.dayAt,
                    nightAt: +f.nightAt,
                    weekendDay: f.weekendDay ? +f.weekendDay : null,
                    weekendNight: f.weekendNight ? +f.weekendNight : null,
                    approval: f.approval === 'on',
                  },
                  'Settings saved. Existing prices are unchanged.',
                )
              }}
            >
              <h3>Pricing &amp; availability</h3>
              <p>
                Indoor cricket is priced per ground. Slides and jumping are
                priced per child. Changes apply to new bookings only.
              </p>
              <div className="actions">
                {(['dayAt', 'nightAt'] as const).map((k, i) => (
                  <label key={k}>
                    {i ? 'Night' : 'Day'} rate starts
                    <select name={k} defaultValue={c[k]}>
                      {hours(0, 24).map((n) => (
                        <option key={n} value={n}>
                          {clock(n)}
                        </option>
                      ))}
                    </select>
                  </label>
                ))}
              </div>
              <div className="actions">
                {(['day', 'night', 'slides', 'jumping'] as const).map((k) => (
                  <label key={k}>
                    {k} · Rs. / hr
                    <input
                      type="number"
                      min={1}
                      required
                      name={k}
                      defaultValue={c[k]}
                    />
                  </label>
                ))}
              </div>
              <p>
                Optional Saturday and Sunday cricket rates. Leave blank to use
                regular rates.
              </p>
              <div className="actions">
                {(['weekendDay', 'weekendNight'] as const).map((k) => (
                  <label key={k}>
                    {k === 'weekendDay' ? 'Weekend day' : 'Weekend night'} · Rs.
                    / hr
                    <input
                      type="number"
                      min={1}
                      max={1000000}
                      step={1}
                      name={k}
                      defaultValue={c[k] ?? ''}
                      placeholder="Regular rate"
                    />
                  </label>
                ))}
              </div>
              <label className="check">
                <input
                  name="approval"
                  type="checkbox"
                  defaultChecked={c.approval}
                />
                Require staff approval for online bookings
              </label>
              <button className="primary" disabled={busy}>
                Save settings
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
