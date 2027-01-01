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
import { VisitorTour, BookingChoice, tourKey } from './welcome'
import { OpeningStrip, TeamPlan } from './matchTools'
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
  const [freeOnly, setFreeOnly] = useState(false)
  const [period, segment] = useState('All'),
    [peek, reveal] = useState(false)
  const storageKey = demo ? 'star-preview-last-v3' : 'star-last-false'
  const [fromAlert, setFromAlert] = useState(false)
  useEffect(() => {
    if (demo || new URLSearchParams(location.search).get('staff') !== 'bookings') return
    setFromAlert(true)
    show('staff')
    // This route only opens the existing staff sign-in or dashboard.
    window.history.replaceState(window.history.state, '', location.pathname)
  }, [demo])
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
  const tourChecked = useRef(false)
  useEffect(() => {
    if (demo || tourChecked.current) return
    const params = new URLSearchParams(location.search)
    const requested = params.get('tour') === '1'
    if (fromAlert || params.has('staff') || screen || (location.hash && !requested)) {
      tourChecked.current = true
      return
    }
    if (!requested && sync === 'loading') return
    tourChecked.current = true
    if (document.querySelector('dialog[open]') || (!requested && (staff || member || last || selected !== null || window.scrollY > 80))) return
    if (!requested) {
      try { if (localStorage.getItem(tourKey)) return }
      catch { try { if (sessionStorage.getItem(tourKey)) return } catch {} }
    } else {
      params.delete('tour')
      window.history.replaceState(window.history.state, '', location.pathname + (params.size ? '?' + params : '') + location.hash)
    }
    show('tour')
  }, [demo, fromAlert, sync, member, staff, last, screen, selected])
  useEffect(() => {
    if (screen!=='tour') return
    try { localStorage.setItem(tourKey,'seen') }
    catch { try { sessionStorage.setItem(tourKey,'seen') } catch {} }
  },[screen])
  const { bookingNotice, unread, dismiss } = useBookingAlerts(view, demo)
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
  const openings: number[] = []
  if (upcoming !== null) {
    for (let t = upcoming; t < base + 90 * 24 && openings.length < 4; t++)
      if (!taken.has(t)) openings.push(t)
  }
  const slotCost = (t: number) =>
    hours(t, duration).reduce((sum, h) => sum + price(a, h, c) * qty, 0)
  const readyQty = Number.isInteger(qty) && qty >= 1 && qty <= 999999
  const dayRate = first ? price(0, first + c.dayAt, c) : c.day
  const nightRate = first ? price(0, first + c.nightAt, c) : c.night
  const rateFor = (period: string, fallback: number) => {
    const next =
      now && sync === 'ok'
        ? findOpening(taken, 0, now, 1, base + 90 * 24, c, period)
        : null
    return next === null ? fallback : price(0, next, c)
  }
  const nextDayRate = rateFor('Day', c.day)
  const nextNightRate = rateFor('Night', c.night)
  const games = view.games
    .filter((g) => g.start + g.duration > now)
    .sort((x, y) => x.start - y.start)
  function setActivity(i: number) {
    setFreeOnly(false)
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
    resumeBooking(false)
    open(!staff && !member && !demo ? 'beforeBooking' : 'checkout')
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
        onTour={() => open('tour')}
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
              <p>Book the entire ground for your team, day or night.</p>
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
              <div
                className="matchRates"
                aria-label="Hourly rates at the next opening for each period"
                role="group"
              >
                <button
                  type="button"
                  onClick={() => browsePeriod('Day')}
                  aria-label={
                    'See day slots, ' + money(nextDayRate) + ' per hour'
                  }
                >
                  <span>
                    <Sun size={18} />
                    Day{' '}
                    <small>
                      {clock(c.dayAt)} – {clock(c.nightAt)}
                    </small>
                  </span>
                  <b>{money(nextDayRate)}</b> <small>/ hour</small>
                </button>
                <button
                  type="button"
                  onClick={() => browsePeriod('Night')}
                  aria-label={
                    'See night slots, ' + money(nextNightRate) + ' per hour'
                  }
                >
                  <span>
                    <Moon size={17} />
                    Night{' '}
                    <small>
                      {clock(c.nightAt)} – {clock(c.dayAt)}
                    </small>
                  </span>
                  <b>{money(nextNightRate)}</b> <small>/ hour</small>
                </button>
              </div>
              <div className="matchActions">
                <a
                  href="#booking"
                  onClick={() => {
                    if (a !== 0 || period !== 'All') setActivity(0)
                    setFreeOnly(false)
                  }}
                >
                  Find a slot <ArrowRight size={19} />
                </a>
                <a href={chat} target="_blank" rel="noreferrer">
                  <Whats /> WhatsApp
                </a>
              </div>
            </div>
          </div>
        </section>
        <OpeningStrip
          times={openings}
          settings={c}
          base={base}
          choose={(t) => jumpTo(t, true)}
          reset={() => setActivity(0)}
          sync={sync}
          refresh={refresh}
        />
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
                        {sync === 'ok' && (
                          <span className="dayCount">
                            {
                              hours(t, 24).filter((h) => shown(h) && valid(h))
                                .length
                            }{' '}
                            open
                          </span>
                        )}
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
                      {clock(c.dayAt)} · {money(dayRate)}
                    </span>
                    <span>
                      <Moon />
                      {clock(c.nightAt)} · {money(nightRate)}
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
                      Next slot ·{' '}
                      {date(nextStart) === day
                        ? ''
                        : stamp(nextStart).split(', ').at(-1) + ' '}
                      {clock(nextStart)}
                    </button>
                  )}
                </div>
                <div className="slotOptions">
                  <span>
                    {duration}h total
                    {a
                      ? ' · ' + qty + (qty === 1 ? ' child' : ' children')
                      : ' · Full ground'}
                  </span>
                  {!a && (
                    <button
                      type="button"
                      aria-pressed={freeOnly}
                      onClick={() => setFreeOnly(!freeOnly)}
                    >
                      <i aria-hidden="true" />
                      Available only
                    </button>
                  )}
                </div>
                <div className="slots">
                  {visibleTimes
                    .filter((t) => !freeOnly || valid(t))
                    .map((t) => (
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
                            ? readyQty
                              ? money(slotCost(t))
                              : 'Check qty'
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
                {now > 0 && sync === 'ok' && !visibleTimes.some(valid) && (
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
              {start !== null && !staff && a === 0 && sync === 'ok' && (
                <TeamPlan start={start} duration={duration} total={total} />
              )}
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
              <h3>Help &amp; staff</h3>
              <button className="textButton" onClick={()=>open('tour')}>Website tour <ArrowRight /></button>
              {!demo && <a href="/staff-demo">Staff demo <ArrowUpRight /></a>}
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
      {screen === 'tour' && (
        <VisitorTour member={!!member || staff} finish={(action)=>{
          if(action==='register'&&!staff){
            resumeBooking(false)
            open(member?'member':'register')
          } else {
            open()
            if(action==='book') requestAnimationFrame(()=>document.getElementById('booking')?.scrollIntoView())
          }
        }}/>
      )}
      {screen === 'beforeBooking' && (
        start===null || staff || member ? (
          <Modal title="Review your selection" close={()=>open()}>
            <p>{start===null?'This slot is no longer available. Please select another time.':'Your sign-in has changed. Please review the booking again.'}</p>
            <button className="primary full" onClick={()=>open()}>Back to booking</button>
          </Modal>
        ) : <BookingChoice activity={activities[a]} cricket={a===0} when={stamp(start)+' · '+range(start,duration)+' PKT'} price={money(total)}
           close={()=>open()} choose={(s)=>{resumeBooking(s!=='checkout');open(s)}}/>
      )}
      {['signIn', 'register', 'member'].includes(screen) && !staff && (
        <Modal
          title={
            member
              ? 'My account'
              : screen === 'register'
                ? 'Create account'
                : 'Member login'
          }
          close={() => open(continueBooking ? (!member && !demo ? 'beforeBooking' : 'checkout') : '')}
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
                send(f, () => {
                  open(continueBooking ? 'checkout' : 'member')
                  resumeBooking(false)
                })
              }
              change={() => open(screen === 'register' ? 'signIn' : 'register')}
            />
          )}
        </Modal>
      )}
      {(screen === 'login' || (screen === 'staff' && !staff && sync !== 'loading')) && (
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
          {!demo && <a className="practiceLogin" href="/staff-demo">Explore the staff demo <ArrowRight size={16}/></a>}
        </Modal>
      )}
      {screen === 'staff' && staff && (
        <Modal title={view.role + ' dashboard'} workspace close={() => open()}>
          {bookingNotice}
          <Staff
            key={view.role}
            fromAlert={fromAlert}
            unread={unread}
            dismiss={dismiss}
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
  const [signal, setSignal] = useState('')
  useEffect(() => {
    if (!signal) return
    const timer = window.setTimeout(() => setSignal(''), 6500)
    return () => window.clearTimeout(timer)
  }, [signal])
  const memory = useRef<
    { key: string; seen: Set<string>; unread: string[] } | undefined
  >(undefined)
  const { role, bookings } = view
  const key = 'star-alerts-v1-' + (demo ? 'preview-' : 'live-') + role
  useEffect(() => {
    if (role === 'guest') {
      memory.current = undefined
      setUnread([])
      setSignal('')
      return
    }
    const stored = (name: string): string[] | undefined => {
      try {
        const items: unknown = JSON.parse(localStorage.getItem(name) || 'null')
        if (Array.isArray(items))
          return items.filter((id) => typeof id === 'string')
      } catch {}
    }
    const state = memory.current?.key === key ? memory.current : undefined
    const first = !state
    const saved = first ? stored(key) : undefined
    const known = state?.seen ?? (saved ? new Set(saved) : undefined)
    const earlier = state?.unread ?? stored(key + '-unread') ?? []
    const ids = bookings
      .filter(
        (b) =>
          b.status !== 'Cancelled' &&
          (known ? !known.has(b.id) : b.status === 'Pending'),
      )
      .map((b) => b.id)
    const seen = new Set(bookings.map((b) => b.id))
    const pendingIds = new Set([...ids, ...earlier])
    const next = bookings
      .filter((b) => b.status !== 'Cancelled' && pendingIds.has(b.id))
      .map((b) => b.id)
    if (
      first ||
      ids.length ||
      seen.size !== known?.size ||
      earlier.length !== next.length
    ) {
      memory.current = { key, seen, unread: next }
      setUnread(next)
      try {
        localStorage.setItem(key, JSON.stringify([...seen]))
        localStorage.setItem(key + '-unread', JSON.stringify(next))
      } catch {}
    }
    if (ids.length) setSignal(ids[0])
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
        window.setTimeout(() => {
          void audio.close().catch(() => {})
        }, 700)
      } catch {}
    }
  }, [bookings, key, role])
  const unreadSet = new Set(unread)
  const list =
    role === 'guest'
      ? []
      : bookings.filter((b) => unreadSet.has(b.id) && b.status !== 'Cancelled')
  const dismiss = (id?: string) => {
    const next = id ? unread.filter((x) => x !== id) : []
    if (memory.current?.key === key) memory.current.unread = next
    setUnread(next)
    if (!id || id === signal) setSignal('')
    try {
      localStorage.setItem(key + '-unread', JSON.stringify(next))
    } catch {}
  }
  const latest = list.find((b) => b.id === signal)
  const bookingNotice = latest ? (
    <aside className="bookingSignal noPrint" role="status">
      <CalendarCheck size={21} />
      <div>
        <b>
          {list.length === 1
            ? activities[latest.a] + ' · ' + latest.status
            : list.length + ' booking alerts'}
        </b>
        <span>
          {stamp(latest.start)} · {range(latest.start, latest.duration)}
        </span>
        <span>
          {latest.id} · {money(latest.total)}
        </span>
      </div>
      <button
        type="button"
        onClick={() => setSignal('')}
        aria-label="Dismiss booking alerts"
      >
        <X size={18} />
      </button>
    </aside>
  ) : null
  return { bookingNotice, unread: list.map((b) => b.id), dismiss }
}
