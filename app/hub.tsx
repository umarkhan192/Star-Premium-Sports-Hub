'use client'
import { useState, useEffect, useCallback, useRef } from 'react'
import {
  CalendarDays,
  ArrowUpRight,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Sun,
  Moon,
  MapPin,
  Trophy,
  Mail,
  Phone,
  LogIn,
  RefreshCw,
  Ticket,
  Plus,
  Minus,
  X,
  Check,
  Expand,
  Zap,
  ShieldCheck,
  Eye,
  EyeOff,
} from 'lucide-react'
import {
  findOpening,
  uid,
  today,
  midnight,
  timeNow,
  clock,
  range,
  date,
  hours,
  stamp,
  price,
  night,
  money,
  activities,
  empty,
  project,
  roles,
  type Booking,
  type Call,
  type FormDataMap,
} from '../lib/model'
import { address, email, chat, contact, map, venue, photo } from '../lib/info'
import { Whats, Logo, Modal, Method, Slip, EventLine } from './shared'
import Staff from './staff'
import { SiteNav, Sport, navigation } from './navigation'
import { MemberForm, MemberPage } from './membership'
import { Images, CalendarCheck, CheckCircle2 } from 'lucide-react'
const api: Call = async (f) => {
  const r = await fetch('/api/hub', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-hub': '1' },
    body: JSON.stringify(f),
  })
  const data = await r.json()
  if (!r.ok) throw Error(data.error || 'Please try again.')
  return data
}
const photographs = ['venue', 'pitch', 'front', 'turf']
const slides = ['samundri', ...photographs.slice(1)]
const captions = [
  'The ground at night',
  'Inside the nets',
  'Entrance on Canal Road',
  'The cricket pitch',
]
const asset = (n: string) => photo(n + '.webp')
export default function Hub({ demoCall }: { demoCall?: Call }) {
  const demo = !!demoCall,
    transport = demoCall || api
  const [view, setView] = useState(() => project(empty(), 'guest')),
    [sync, setSync] = useState('loading')
  const [screen, show] = useState(''),
    [index, slide] = useState(0),
    [active, setActive] = useState('home')
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [slip, setSlip] = useState<Booking>(),
    [picture, setPicture] = useState(0)
  const [now, setNow] = useState(0),
    [day, setDay] = useState(''),
    [a, choose] = useState(0),
    [qty, quantity] = useState(1),
    [duration, durationOf] = useState(1),
    [selected, select] = useState<number | null>(null)
  const [period, segment] = useState('All'),
    [peek, reveal] = useState(false)
  const storageKey = demo ? 'star-preview-last-v3' : 'star-last-false'
  const touch = useRef([0, 0])
  function changePhoto(step: number) {
    slide((current) => (current + step + slides.length) % slides.length)
  }
  function showPhoto(which: number) {
    setPicture(which)
    open('photo')
  }
  const [last, setLast] = useState(''),
    request = useRef(''),
    seq = useRef(0)
  const member = view.member,
    staff = view.role !== 'guest',
    c = view.settings
  const bookingNotice = useBookingAlerts(view, demo)
  const refresh = useCallback(async () => {
    const n = ++seq.current
    try {
      const d = await transport({ action: 'view' })
      if (n === seq.current) {
        setView(d.view)
        setSync('ok')
      }
    } catch {
      if (n === seq.current) setSync('offline')
    }
  }, [transport])
  useEffect(() => {
    function tick() {
      const t = timeNow()
      setNow(t)
      setDay((d) => (d && d >= today() ? d : today()))
    }
    tick()
    refresh()
    try {
      setLast(localStorage.getItem(storageKey) || '')
    } catch {}
    const timer = setInterval(() => {
      tick()
      if (!document.hidden) refresh()
    }, 15000)
    function scroll() {
      let found = 'home'
      for (const [id] of navigation) {
        const el = document.getElementById(id)
        if (el && el.getBoundingClientRect().top < 140) found = id
      }
      if (
        window.scrollY + window.innerHeight >=
        document.documentElement.scrollHeight - 4
      )
        found =
          location.hash === '#gallery' &&
          (document.getElementById('gallery')?.getBoundingClientRect().top ??
            -1) >= 0
            ? 'gallery'
            : 'contact'
      setActive(found)
    }
    function resume() {
      if (!document.hidden) {
        tick()
        refresh()
      }
    }
    window.addEventListener('hashchange', scroll)
    window.addEventListener('resize', scroll)
    scroll()
    document.addEventListener('visibilitychange', resume)
    window.addEventListener('scroll', scroll)
    return () => {
      clearInterval(timer)
      window.removeEventListener('hashchange', scroll)
      window.removeEventListener('resize', scroll)
      document.removeEventListener('visibilitychange', resume)
      window.removeEventListener('scroll', scroll)
    }
  }, [storageKey, refresh])
  function open(s = '') {
    reveal(false)
    show(s)
    setError('')
  }
  async function send(f: FormDataMap, after?: (b?: Booking) => void) {
    if (busy) return
    setBusy(true)
    setError('')
    seq.current++
    try {
      const result = await transport(f)
      seq.current++
      setView(result.view)
      setSync('ok')
      after?.(result.slip)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not reach the venue.')
      refresh()
    } finally {
      setBusy(false)
    }
  }
  const first = day ? midnight(day) : 0,
    taken = new Set(view.taken)
  const base = now ? midnight(today()) : 0
  const week = Math.max(0, Math.floor((first - base) / 144) * 6)
  const days = hours(0, 6).map((i) => base + (week + i) * 24)
  const nextStart =
    now && sync === 'ok'
      ? findOpening(
          taken,
          a,
          Math.max(now, first),
          duration,
          base + 90 * 24,
          c,
          period,
        )
      : null
  const shown = (t: number) =>
    period === 'All' || (period === 'Night') === night(t, c)
  const valid = (t: number) =>
    t >= Math.ceil(now) &&
    (a !== 0 || hours(t, duration).every((x) => !taken.has(x)))
  const times = now ? hours(first, 24).filter((t) => t >= Math.ceil(now)) : []
  const visibleTimes = times.filter(shown)
  const start =
    selected !== null && valid(selected) && date(selected) === day
      ? selected
      : null
  const rates =
    start !== null ? hours(start, duration).map((t) => price(a, t, c)) : []
  const total = rates.reduce((s, r) => s + r * qty, 0)
  const upcoming =
    now && sync === 'ok'
      ? findOpening(taken, 0, now, 1, base + 24 * 90, c)
      : null
  const upcomingLabel =
    upcoming === null
      ? ''
      : date(upcoming) === today()
        ? 'Today'
        : date(upcoming) === date(base + 24)
          ? 'Tomorrow'
          : stamp(upcoming)
  const games = view.games
    .filter((g) => g.start + g.duration > now)
    .sort((x, y) => x.start - y.start)
  function setActivity(i: number) {
    segment('All')
    choose(i)
    quantity(1)
    select(null)
    durationOf(1)
  }
  function onDate(d: string) {
    if (d && d >= today() && d <= date(midnight(today()) + 89 * 24)) {
      setDay(d)
      select(null)
    }
  }
  function browse(i: number) {
    setActivity(i)
    document.getElementById('booking')?.scrollIntoView()
  }
  function jumpTo(t: number, counter = false) {
    if (counter) setActivity(0)
    onDate(date(t))
    select(t)
    requestAnimationFrame(() =>
      document.getElementById('timeGrid')?.scrollIntoView({ block: 'center' }),
    )
  }
  function browsePeriod(p: string) {
    setActivity(0)
    segment(p)
    if (sync === 'ok' && now) {
      const t = findOpening(taken, 0, now, 1, base + 90 * 24, c, p)
      if (t !== null) onDate(date(t))
    }
    document.getElementById('booking')?.scrollIntoView()
  }
  function checkout() {
    request.current = uid()
    open('checkout')
  }
  function reserve(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (start === null)
      return setError(
        'The selected time is no longer available. Please select a new one.',
      )
    const f = Object.fromEntries(new FormData(e.currentTarget))
    send(
      {
        ...f,
        action: 'book',
        key: request.current,
        expectedMember: member?.id || '',
        expectedRole: view.role,
        a,
        qty,
        start,
        duration,
        total,
      },
      (b) => {
        if (!b) return
        setSlip(b)
        select(null)
        open('slip')
        if (!staff && !member) {
          setLast(b.key)
          try {
            localStorage.setItem(storageKey, b.key)
          } catch {}
        }
      },
    )
  }
  function history() {
    open('lookup')
    send({ action: 'lookup', key: last }, (b) => {
      setSlip(b)
      open('slip')
    })
  }
  const openStaff = () => open(staff ? 'staff' : 'login')
  const primary = (
    <button
      className="primary full"
      disabled={start === null || !qty || qty > 999999 || sync !== 'ok' || busy}
      onClick={checkout}
    >
      {staff ? 'New booking' : 'Continue'}
      <ArrowRight size={19} />
    </button>
  )
  const warning = error ? (
    <p role="alert" className="alert">
      {error}
    </p>
  ) : null
  const [continueBooking, resumeBooking] = useState(false)
  const account = (resume = false) => {
    resumeBooking(resume)
    open(member ? 'member' : 'signIn')
  }
  const line =
    start !== null ? (
      <>
        <div className="pair">
          <span>Date</span>
          <b>{stamp(start, true)}</b>
        </div>
        <div className="pair">
          <span>Time</span>
          <b>{range(start, duration)}</b>
        </div>
        {[...new Set(rates)].map((r) => (
          <div className="pair" key={r}>
            <span>
              {rates.filter((t) => t === r).length} hr × {money(r)}
              {a ? ' × ' + qty : ''}
            </span>
            <b>{money(rates.filter((t) => t === r).length * r * qty)}</b>
          </div>
        ))}
      </>
    ) : (
      <p className="hint">
        <Clock3 />
        Select an available start time to see your total.
      </p>
    )
  const showContinue = start !== null && !screen && active === 'booking'
  return (
    <>
      {!screen && bookingNotice}
      <SiteNav
        active={active}
        settings={c}
        member={member}
        staff={staff}
        hideDock={!!screen || showContinue}
        hasSlip={!!last && !staff && !member}
        onAccount={() => account()}
        onRegister={() => {
          resumeBooking(false)
          open('register')
        }}
        onStaff={openStaff}
        onSlip={history}
        onActivity={(i) => {
          if (i !== a) setActivity(i)
        }}
      />
      <main id="content" tabIndex={-1}>
        <section id="home" aria-labelledby="venueTitle">
          <div className="matchIntro wrap">
            <div className="matchLead">
              <div className="openNow">
                <span>Open 24/7</span>
                <i aria-hidden="true" />
                <a href={map} target="_blank" rel="noreferrer">
                  <MapPin size={16} />
                  Canal Road, Samundri
                </a>
              </div>
              <h1 id="venueTitle">
                Indoor cricket
                <br />
                <em>in Samundri.</em>
              </h1>
              <p>Reserve the whole ground for your team, by the hour.</p>
            </div>
            <figure
              className="matchPhoto"
              aria-label="Ground photos"
              aria-roledescription="carousel"
              onTouchStart={(e) => {
                touch.current = [e.touches[0].clientX, e.touches[0].clientY]
              }}
              onTouchEnd={(e) => {
                const dx = e.changedTouches[0].clientX - touch.current[0],
                  dy = e.changedTouches[0].clientY - touch.current[1]
                if (Math.abs(dx) > 55 && Math.abs(dx) > 2 * Math.abs(dy))
                  changePhoto(dx < 0 ? 1 : -1)
              }}
              onKeyDown={(e) => {
                if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
                  e.preventDefault()
                  changePhoto(e.key === 'ArrowLeft' ? -1 : 1)
                }
              }}
            >
              <button
                className="matchEnlarge"
                onClick={() => showPhoto(index === 0 ? -1 : index)}
                aria-label={
                  index === 0
                    ? 'Enlarge edited ground photo'
                    : 'Enlarge ' + captions[index]
                }
              >
                <img
                  key={index}
                  data-photo={slides[index]}
                  src={asset(slides[index])}
                  width="1536"
                  height="1024"
                  alt={
                    index === 0
                      ? 'Star Premium Sports Hub at dusk, edited exterior view'
                      : captions[index]
                  }
                  fetchPriority="high"
                  draggable={false}
                />
              </button>
              <div className="frameMarks" aria-hidden="true">
                {slides.map((name, i) => (
                  <i key={name} className={i === index ? 'showing' : ''} />
                ))}
              </div>
              <figcaption>
                <button
                  className="matchSource"
                  onClick={() => showPhoto(index === 0 ? 0 : index)}
                >
                  <Images size={17} />
                  {index === 0 ? 'View original' : 'View photo'}
                </button>
                <div className="matchControls">
                  <span aria-live="polite" aria-atomic="true">
                    <strong>0{index + 1}</strong> / 0{slides.length}
                  </span>
                  <button
                    aria-label="Previous photo"
                    onClick={() => changePhoto(-1)}
                  >
                    <ChevronLeft />
                  </button>
                  <button
                    aria-label="Next photo"
                    onClick={() => changePhoto(1)}
                  >
                    <ChevronRight />
                  </button>
                </div>
              </figcaption>
            </figure>
            <div className="matchDetails">
              <div className="matchRates">
                <button
                  type="button"
                  onClick={() => browsePeriod('Day')}
                  aria-label={'See day slots, ' + money(c.day) + ' per hour'}
                >
                  <span>
                    <Sun size={18} />
                    Day{' '}
                    <small>
                      {clock(c.dayAt)} – {clock(c.nightAt)}
                    </small>
                  </span>
                  <b>{money(c.day)}</b> <small>/ hour</small>
                </button>
                <button
                  type="button"
                  onClick={() => browsePeriod('Night')}
                  aria-label={
                    'See night slots, ' + money(c.night) + ' per hour'
                  }
                >
                  <span>
                    <Moon size={17} />
                    Night{' '}
                    <small>
                      {clock(c.nightAt)} – {clock(c.dayAt)}
                    </small>
                  </span>
                  <b>{money(c.night)}</b> <small>/ hour</small>
                </button>
              </div>
              <div className="matchActions">
                <a
                  href="#booking"
                  onClick={() => {
                    if (a !== 0 || period !== 'All') setActivity(0)
                  }}
                >
                  Choose a time <ArrowRight size={19} />
                </a>
                <a href={chat} target="_blank" rel="noreferrer">
                  <Whats /> WhatsApp
                </a>
              </div>
              <div className="quickOpen">
                {upcoming !== null ? (
                  <button onClick={() => jumpTo(upcoming, true)}>
                    <CalendarCheck size={17} />
                    <span>Next slot</span>{' '}
                    <b>
                      {upcomingLabel}, {clock(upcoming)} – {clock(upcoming + 1)}
                    </b>
                    <ChevronRight size={16} />
                  </button>
                ) : sync === 'offline' ? (
                  <button onClick={refresh}>
                    <RefreshCw size={16} />
                    Retry availability
                  </button>
                ) : (
                  <small>
                    {sync === 'ok'
                      ? 'No free cricket slots in the next 90 days.'
                      : 'Checking availability…'}
                  </small>
                )}
              </div>
            </div>
          </div>
        </section>
        <section id="booking" className="wrap section">
          <div className="reserveHead">
            <div className="sectionTitle">
              <h2>Book your session</h2>
              <div className="right">
                {last && !staff && !member && (
                  <button className="textButton" onClick={history}>
                    <Ticket />
                    My booking
                  </button>
                )}
                <span
                  className="live"
                  style={
                    sync === 'offline' ? { background: '#ba4030' } : undefined
                  }
                />
                {demo
                  ? 'Demo schedule'
                  : sync === 'ok'
                    ? 'Live availability'
                    : sync === 'loading'
                      ? 'Checking…'
                      : 'Offline'}
              </div>
            </div>
            <div className="sports" role="group" aria-label="Choose activity">
              {activities.map((name, i) => (
                <button
                  key={name}
                  aria-pressed={a === i}
                  onClick={() => {
                    if (a !== i) setActivity(i)
                    document.getElementById('booking')?.scrollIntoView()
                  }}
                >
                  <span className="sportArt">
                    <Sport i={i} />
                  </span>
                  <span>
                    <b>{name}</b>
                    <small>
                      {i
                        ? money(i === 1 ? c.slides : c.jumping) +
                          ' / child / hr'
                        : 'Exclusive ground'}
                    </small>
                  </span>
                  {a === i ? (
                    <Check className="tick" />
                  ) : (
                    <ChevronRight className="cardArrow" />
                  )}
                </button>
              ))}
            </div>
          </div>

          {sync === 'offline' && (
            <button className="ghost" onClick={refresh}>
              <RefreshCw />
              Retry availability
            </button>
          )}
          <div className="layout">
            <div className="picker">
              <div className="pair dateHead">
                <h3>Select date</h3>
                <div className="dateNav">
                  <button
                    aria-label="Previous six days"
                    className="icon"
                    disabled={!week}
                    onClick={() => onDate(date(base + (week - 6) * 24))}
                  >
                    <ChevronLeft />
                  </button>
                  <label className="datePick">
                    <CalendarDays size={17} />
                    {day
                      ? new Date(first * 3600000).toLocaleString('en-GB', {
                          month: 'long',
                          year: 'numeric',
                          timeZone: 'UTC',
                        })
                      : 'Calendar'}
                    <input
                      aria-label="Choose date"
                      type="date"
                      value={day}
                      min={now ? today() : undefined}
                      max={now ? date(base + 89 * 24) : undefined}
                      onClick={(e) => {
                        try {
                          e.currentTarget.showPicker()
                        } catch {}
                      }}
                      onChange={(e) => onDate(e.target.value)}
                    />
                  </label>
                  <button
                    aria-label="Next six days"
                    className="icon"
                    disabled={week >= 84}
                    onClick={() => onDate(date(base + (week + 6) * 24))}
                  >
                    <ChevronRight />
                  </button>
                </div>
              </div>
              <div className="dates">
                {now
                  ? days.map((t, i) => (
                      <button
                        key={t}
                        aria-pressed={day === date(t)}
                        onClick={() => onDate(date(t))}
                      >
                        <small>
                          {t === base ? 'Today' : stamp(t).slice(0, 3)}
                        </small>
                        <strong>{date(t).slice(-2)}</strong>
                      </button>
                    ))
                  : null}
              </div>
              <div className="options">
                <label>
                  Duration
                  <select
                    value={duration}
                    onChange={(e) => {
                      durationOf(+e.target.value)
                      select(null)
                    }}
                  >
                    {hours(1, 24).map((n) => (
                      <option key={n} value={n}>
                        {n} hour{n > 1 ? 's' : ''}
                      </option>
                    ))}
                  </select>
                </label>
                {a !== 0 ? (
                  <div className="childField">
                    <label htmlFor="childCount">Children</label>
                    <div className="step">
                      <button
                        aria-label="Fewer children"
                        onClick={() => quantity(Math.max(1, qty - 1))}
                      >
                        <Minus />
                      </button>
                      <input
                        aria-label="Children"
                        id="childCount"
                        type="number"
                        value={qty || ''}
                        min="1"
                        max="999999"
                        onChange={(e) =>
                          quantity(Math.max(0, Math.floor(+e.target.value)))
                        }
                        onBlur={() => quantity(qty || 1)}
                      />
                      <button
                        aria-label="More children"
                        onClick={() => quantity(qty + 1)}
                        disabled={qty >= 999999}
                      >
                        <Plus />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="pricing">
                    <span>
                      <Sun />
                      {clock(c.dayAt)} · {money(c.day)}
                    </span>
                    <span>
                      <Moon />
                      {clock(c.nightAt)} · {money(c.night)}
                    </span>
                  </div>
                )}
              </div>
              {qty > 999999 && (
                <p role="alert" className="alert">
                  Enter up to 999,999 children per booking.
                </p>
              )}
              <div id="timeGrid">
                <div className="pair">
                  <h3>
                    Start time <small>PKT</small>
                  </h3>
                  <div className="segments">
                    {['All', 'Day', 'Night'].map((p) => (
                      <button
                        key={p}
                        aria-pressed={period === p}
                        onClick={() => {
                          segment(p)
                          if (
                            p !== 'All' &&
                            start !== null &&
                            night(start, c) !== (p === 'Night')
                          )
                            select(null)
                        }}
                      >
                        {p === 'Day' ? (
                          <Sun size={14} />
                        ) : p === 'Night' ? (
                          <Moon size={14} />
                        ) : null}
                        {p}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="pickLine">
                  <small>
                    {first ? stamp(first) : ''} ·{' '}
                    {sync === 'ok'
                      ? visibleTimes.filter(valid).length + ' available'
                      : sync === 'offline'
                        ? 'Offline'
                        : 'Checking availability'}
                  </small>
                  {nextStart !== null && (
                    <button
                      className="textButton"
                      onClick={() => jumpTo(nextStart)}
                    >
                      <Zap size={14} />
                      Next free ·{' '}
                      {date(nextStart) === day
                        ? ''
                        : stamp(nextStart).split(', ').at(-1) + ' '}
                      {clock(nextStart)}
                    </button>
                  )}
                </div>
                <div className="slots">
                  {visibleTimes.map((t) => (
                    <button
                      key={t}
                      disabled={!valid(t) || sync !== 'ok'}
                      aria-pressed={start === t}
                      onClick={() => select(start === t ? null : t)}
                    >
                      {start === t && (
                        <CheckCircle2 className="selectedClock" size={13} />
                      )}
                      {clock(t)}
                      <small>
                        {valid(t)
                          ? money(price(a, t, c))
                          : taken.has(t)
                            ? games.some(
                                (g) =>
                                  g.block &&
                                  g.start <= t &&
                                  g.start + g.duration > t,
                              )
                              ? 'Event'
                              : 'Booked'
                            : 'Unavailable'}
                      </small>
                    </button>
                  ))}
                </div>
                {now > 0 && !visibleTimes.some(valid) && (
                  <div className="notice">
                    No matching start times left.{' '}
                    {first < base + 89 * 24 && (
                      <button
                        className="textButton"
                        onClick={() => onDate(date(first + 24))}
                      >
                        Try next day <ArrowRight />
                      </button>
                    )}
                  </div>
                )}
                {selected !== null && start === null && (
                  <p className="alert" role="status">
                    That time is no longer available. Please select another
                    hour.
                  </p>
                )}
              </div>
            </div>
            <aside className="summary">
              <h3>
                <Ticket /> Booking summary
              </h3>
              {start !== null && (
                <button
                  className="deselectTime"
                  onClick={() => select(null)}
                  aria-label="Clear start time"
                >
                  <X size={16} />
                  Clear
                </button>
              )}
              <div className="pair">
                <span>Activity</span>
                <b>{activities[a]}</b>
              </div>
              <div className="pair">
                <span>{a ? 'Children' : 'Ground'}</span>
                <b>{a ? qty : 'Full ground'}</b>
              </div>
              <div className="pair">
                <span>Duration</span>
                <b>
                  {duration} hour{duration === 1 ? '' : 's'}
                </b>
              </div>
              {line}
              <div className="pair total" aria-live="polite">
                <b>Total</b>
                <strong>{start !== null ? money(total) : '—'}</strong>
              </div>
              {primary}
              {!staff && a === 0 && (
                <button className="pointsNote" onClick={() => account()}>
                  {member
                    ? member.points + ' points · View membership'
                    : 'Sign in to earn 10 points for this match'}
                  <ArrowUpRight size={15} />
                </button>
              )}
              <small>
                <ShieldCheck />
                {staff
                  ? 'Counter booking'
                  : c.approval
                    ? 'Staff confirmation required'
                    : 'Instant confirmation'}{' '}
                · Pay at venue
              </small>
            </aside>
          </div>
          {demo && (
            <p className="demoFootnote">
              Preview only · Bookings stay in this browser. Use fictional
              details.
            </p>
          )}
          {showContinue && start !== null && (
            <div className="mobileBar">
              <button
                className="clearPick"
                aria-label="Clear selected time"
                onClick={() => select(null)}
              >
                <X size={16} />
              </button>
              <span aria-live="polite">
                {stamp(start)} · {clock(start)} · {duration}h
                <b>{money(total)}</b>
              </span>
              {primary}
            </div>
          )}
        </section>
        {!staff && (
          <section className="loyaltyBand" id="membership">
            <div className="wrap">
              <div>
                <h2>Cricket membership</h2>
                <p>
                  Earn 10 points per completed booking. Ask staff to redeem 100
                  points for Rs. 100 off one match.
                </p>
              </div>
              <button
                onClick={() => {
                  resumeBooking(false)
                  open(member ? 'member' : 'register')
                }}
              >
                {member
                  ? member.points + ' points · My account'
                  : 'Join the club'}{' '}
                <ArrowRight size={17} />
              </button>
            </div>
          </section>
        )}
        <section id="events" className="eventSection">
          <div className="wrap section">
            <div className="sectionTitle">
              <h2>Events & tournaments</h2>
              <Trophy size={22} />
            </div>
            {games.length ? (
              <div className="events">
                {games.map((g) => (
                  <article className="event" key={g.id}>
                    <time dateTime={date(g.start)}>
                      <span>
                        {new Date(
                          date(g.start) + 'T00:00:00Z',
                        ).toLocaleDateString('en-GB', {
                          month: 'short',
                          timeZone: 'UTC',
                        })}
                      </span>
                      <b>{date(g.start).slice(-2)}</b>
                    </time>
                    <div className="eventDetails">
                      <span className="kicker">
                        {g.kind} · {stamp(g.start, true)}
                      </span>
                      <h3>{g.title}</h3>
                      <EventLine {...g} />
                      {g.detail && <p>{g.detail}</p>}
                    </div>
                    <a
                      className="textButton"
                      href={
                        chat +
                        '?text=' +
                        encodeURIComponent('Please send details for ' + g.title)
                      }
                      target="_blank"
                      rel="noreferrer"
                    >
                      <Whats />
                      Enquire on WhatsApp
                    </a>
                  </article>
                ))}
              </div>
            ) : (
              <div className="empty">
                <Trophy className="bigCup" />
                <div>
                  <h3>No upcoming events yet</h3>
                  <p>New tournaments and community events will appear here.</p>
                </div>
                <a
                  className="outline"
                  href={chat}
                  target="_blank"
                  rel="noreferrer"
                >
                  <Whats />
                  Ask about events
                </a>
              </div>
            )}
          </div>
        </section>
        <section id="gallery" className="wrap section">
          <div className="sectionTitle">
            <h2>Ground photos</h2>
            <span className="right">
              <MapPin /> Samundri
            </span>
          </div>
          <div className="gallery">
            {photographs.map((n, i) => (
              <button
                key={n}
                aria-label={'Gallery · Enlarge ' + captions[i]}
                onClick={() => {
                  setPicture(i)
                  open('photo')
                }}
              >
                <img
                  loading="lazy"
                  data-photo={n}
                  src={asset(n)}
                  alt={captions[i]}
                />
                <span className="caption">{captions[i]}</span>
                <Expand />
              </button>
            ))}
          </div>
          <div className="familyRow">
            <div>
              <h2>For the kids</h2>
              <p>Slides and jumping are available even during a match.</p>
            </div>
            <div>
              {[1, 2].map((i) => (
                <button key={i} onClick={() => browse(i)}>
                  <Sport i={i} />
                  <span>
                    {activities[i]}
                    <small>
                      {money(i === 1 ? c.slides : c.jumping)} per child / hr
                    </small>
                  </span>
                  <ArrowUpRight size={18} />
                </button>
              ))}
            </div>
          </div>
        </section>
      </main>
      <footer id="contact">
        <div className="wrap">
          <div className="footTop">
            <div>
              <Logo />
              <p>
                Indoor cricket in Samundri
                <br />
                Open 24 hours, every day
              </p>
            </div>
            <div>
              <h3>Contact the hub</h3>
              <a href={chat}>
                <Whats />
                WhatsApp · {contact}
              </a>
              <a href="tel:+923356260533">
                <Phone />
                Call the venue
              </a>
              <a href={'mailto:' + email}>
                <Mail />
                {email}
              </a>
            </div>
            <div>
              <h3>Visit us</h3>
              <p>{address}</p>
              <a
                className="textButton"
                href={map}
                target="_blank"
                rel="noreferrer"
              >
                Find on Google Maps <ArrowUpRight />
              </a>
            </div>
            <div>
              <h3>Staff</h3>
              <button className="textButton" onClick={openStaff}>
                {staff ? 'Dashboard' : 'Staff login'}
                <LogIn />
              </button>
            </div>
          </div>
          <div className="footBottom">
            <span>
              For a professional website,{' '}
              <a href="https://wa.me/923235263675">
                contact Umer · 0323 5263675
              </a>{' '}
              &nbsp;·&nbsp;{' '}
              <a href="https://umar-portfolio-liart.vercel.app">Portfolio ↗</a>
            </span>
            <b>Made by Umar</b>
          </div>
        </div>
      </footer>
      {['signIn', 'register', 'member'].includes(screen) && !staff && (
        <Modal
          title={
            member
              ? 'My account'
              : screen === 'register'
                ? 'Create account'
                : 'Member login'
          }
          close={() => open(continueBooking ? 'checkout' : '')}
        >
          {member ? (
            <MemberPage
              m={member}
              busy={busy}
              error={error}
              open={(b) => {
                setSlip(b)
                open('slip')
              }}
              leave={() =>
                send({ action: 'logout' }, () => {
                  setSlip(undefined)
                  open()
                })
              }
              book={() => {
                open()
                browse(0)
              }}
            />
          ) : (
            <MemberForm
              demo={demo}
              busy={busy}
              join={screen === 'register'}
              error={error}
              submit={(f) =>
                send(f, () => open(continueBooking ? 'checkout' : 'member'))
              }
              change={() => open(screen === 'register' ? 'signIn' : 'register')}
            />
          )}
        </Modal>
      )}
      {(screen === 'login' || (screen === 'staff' && !staff)) && (
        <Modal title={demo ? 'Staff demo' : 'Staff login'} close={() => open()}>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              send(
                {
                  action: 'login',
                  ...Object.fromEntries(new FormData(e.currentTarget)),
                },
                () => open('staff'),
              )
            }}
          >
            <p>
              {demo
                ? 'Choose a role to explore sample data in this browser.'
                : 'Select your role and enter your staff password.'}
            </p>
            <label>
              Role
              <select name="role">
                {roles.map((r) => (
                  <option value={r} key={r}>
                    {r[0].toUpperCase() + r.slice(1)}
                  </option>
                ))}
              </select>
            </label>
            {!demo && (
              <label>
                Password
                <span className="password">
                  <input
                    type={peek ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    name="password"
                  />
                  <button
                    type="button"
                    aria-label={peek ? 'Hide password' : 'Show password'}
                    onClick={() => reveal(!peek)}
                  >
                    {peek ? <EyeOff /> : <Eye />}
                  </button>
                </span>
              </label>
            )}
            {warning}
            <button disabled={busy} className="primary full">
              {demo ? 'Open dashboard' : 'Sign in'} <ArrowRight />
            </button>
          </form>
        </Modal>
      )}
      {screen === 'staff' && staff && (
        <Modal title={view.role + ' dashboard'} workspace close={() => open()}>
          {bookingNotice}
          <Staff
            key={view.role}
            {...{ view, send, busy, error, demo, sync, refresh }}
            clearError={() => setError('')}
            exit={() => open()}
            close={() => open()}
            book={(t) => {
              open()
              if (t !== undefined) jumpTo(t, true)
              else {
                setActivity(0)
                onDate(today())
                requestAnimationFrame(() =>
                  document.getElementById('booking')?.scrollIntoView(),
                )
              }
            }}
          />
        </Modal>
      )}
      {screen === 'checkout' && (
        <Modal
          title={staff ? 'Counter booking' : 'Your booking'}
          close={() => open()}
        >
          <form onSubmit={reserve}>
            <h3>{activities[a]}</h3>
            {start === null && (
              <p role="alert" className="alert">
                This time is no longer available. Close this form and choose a
                new time.
              </p>
            )}
            {line}
            <div className="pair total">
              <b>Total</b>
              <strong>{money(total)}</strong>
            </div>
            {member ? (
              <div className="memberLinked">
                <b>{member.name}</b>
                <small>
                  {member.phone} · {member.points} points
                </small>
                {a === 0 && (
                  <p>
                    Earn 10 points after the match. Ask staff about discounts
                    before paying.
                  </p>
                )}
              </div>
            ) : (
              <>
                {!staff && (
                  <button
                    type="button"
                    className="pointsNote"
                    onClick={() => account(true)}
                  >
                    Member login {a === 0 ? '· Earn 10 points' : ''}
                    <ArrowRight size={16} />
                  </button>
                )}
                <label>
                  Booking name
                  <input
                    required
                    name="name"
                    minLength={2}
                    maxLength={80}
                    placeholder="Full name"
                    autoComplete="name"
                  />
                </label>
                <label>
                  Mobile number
                  <input
                    required
                    type="tel"
                    name="phone"
                    placeholder="03XX XXXXXXX"
                    autoComplete="tel"
                  />
                </label>
                {staff && (
                  <label>
                    Member ID (optional)
                    <input
                      name="memberCode"
                      placeholder="SP-…"
                      maxLength={18}
                    />
                    <small>
                      Enter the member’s registered mobile number above. Leave
                      the ID empty for a walk-in.
                    </small>
                  </label>
                )}
              </>
            )}
            <Method />
            <p>
              {demo ? 'Demo only. Use sample details. ' : ''}No online charge.
              Staff will verify payment at the venue.{' '}
              {c.approval && !staff
                ? 'Your request will reserve this time until staff review.'
                : ''}
            </p>
            {warning}
            <button
              className="primary full"
              disabled={busy || !start || !qty || qty > 999999 || sync !== 'ok'}
            >
              {busy
                ? 'Saving…'
                : c.approval && !staff
                  ? 'Request booking'
                  : 'Confirm booking'}
              <ArrowRight />
            </button>
          </form>
        </Modal>
      )}
      {screen === 'lookup' && (
        <Modal title="My booking" close={() => open()}>
          {warning || 'Checking booking…'}
        </Modal>
      )}
      {screen === 'slip' &&
        slip?.memberId &&
        !staff &&
        member?.id !== slip.memberId && (
          <Modal title="Member booking" close={() => open()}>
            <p>
              This booking is private. Sign in with the account that made it to
              view the receipt.
            </p>
            <button className="primary full" onClick={() => account()}>
              Member login
            </button>
          </Modal>
        )}
      {screen === 'slip' &&
        slip &&
        (!slip.memberId || staff || member?.id === slip.memberId) && (
          <Modal
            title={slip.payments.length ? 'Payment receipt' : 'Booking slip'}
            close={() => open()}
          >
            <Slip
              b={member?.visits.find((b) => b.id === slip.id) ?? slip}
              demo={demo}
            />
            {member && (
              <button className="textButton" onClick={() => account()}>
                My account <ArrowRight />
              </button>
            )}
            {staff && (
              <button className="textButton" onClick={openStaff}>
                Open dashboard <ArrowRight />
              </button>
            )}
          </Modal>
        )}
      {screen === 'photo' && (
        <Modal
          title={picture < 0 ? 'The ground at dusk' : captions[picture]}
          wide
          close={() => open()}
        >
          <img
            className="largePic"
            src={asset(picture < 0 ? 'samundri' : photographs[picture])}
            alt={
              picture < 0
                ? 'Edited view of the cricket ground at dusk'
                : captions[picture]
            }
          />
          {picture < 0 ? (
            <div className="photoNote">
              <small>AI-retouched venue photo. Details may differ.</small>
              <button className="textButton" onClick={() => setPicture(0)}>
                View original <ArrowRight />
              </button>
            </div>
          ) : (
            <div className="pair">
              <button
                className="icon"
                onClick={() => setPicture((picture + 3) % 4)}
                aria-label="Previous photo"
              >
                <ChevronLeft />
              </button>
              {picture + 1} / 4
              <button
                className="icon"
                aria-label="Next photo"
                onClick={() => setPicture((picture + 1) % 4)}
              >
                <ChevronRight />
              </button>
            </div>
          )}
        </Modal>
      )}
    </>
  )
}

function useBookingAlerts(view: ReturnType<typeof project>, demo: boolean) {
  const [unread, setUnread] = useState<string[]>([])
  const memory = useRef(new Map<string, Set<string>>())
  const {role, bookings} = view
  const key = 'star-alerts-v1-' + (demo ? 'preview-' : 'live-') + role
  useEffect(() => {
    if (role === 'guest') {
      setUnread([])
      return
    }
    let known = memory.current.get(key)
    const first = !known
    if (!known) {
      try {
        const raw = localStorage.getItem(key)
        if (raw) known = new Set<string>(JSON.parse(raw))
      } catch {}
    }
    const fresh = bookings.filter(b => b.status !== 'Cancelled' &&
      (known ? !known.has(b.id) : b.status === 'Pending'))
    const seen = new Set(known)
    for (const b of bookings) seen.add(b.id)
    memory.current.set(key, seen)
    try { localStorage.setItem(key, JSON.stringify([...seen])) } catch {}
    const ids = fresh.map(b => b.id)
    setUnread(old => first ? ids : [...new Set([...ids, ...old])])
    if (ids.length && !first) {
      try {
        const audio = new AudioContext()
        const tone = audio.createOscillator()
        const gain = audio.createGain()
        tone.frequency.value = 740
        gain.gain.value = 0.05
        gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.35)
        tone.connect(gain).connect(audio.destination)
        tone.start()
        tone.stop(audio.currentTime + 0.36)
        window.setTimeout(() => { void audio.close().catch(() => {}) }, 700)
      } catch {}
    }
  }, [bookings, key, role])
  if (role === 'guest' || !unread.length) return null
  const list = bookings.filter(b => unread.includes(b.id) && b.status !== 'Cancelled')
  if (!list.length) return null
  return (
    <aside aria-label="Booking alerts" style={{
      position:'fixed', bottom:'max(18px, env(safe-area-inset-bottom))', right:14,
      width:'min(370px, calc(100vw - 28px))', maxHeight:'35dvh', overflow:'auto',
      zIndex:9999, background:'#102d56',color:'white',padding:16,borderRadius:16,
      boxShadow:'0 8px 35px #102d5633',fontSize:14,lineHeight:1.6
    }}>
      <div style={{display:'flex',alignItems:'center',justifyContent:'space-between'}}>
        <strong role="status">Booking alerts ({list.length})</strong>
        <button type="button" onClick={() => setUnread([])}
          style={{background:'#eef5ff',color:'#12345a',padding:'6px 12px',borderRadius:9}}>Dismiss</button>
      </div>
      {list.map(b => <div key={b.id} style={{borderTop:'1px solid #ffffff38',paddingTop:8,marginTop:8}}>
        <strong>{activities[b.a]} · {b.status}</strong><br/>
        {stamp(b.start)} · {range(b.start,b.duration)} PKT<br/>
        {b.id} · {money(b.total)}
      </div>)}
    </aside>
  )
}
