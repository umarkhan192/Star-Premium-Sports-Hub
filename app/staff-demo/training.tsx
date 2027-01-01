'use client'
import { useEffect, useState, useRef } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  BellRing,
  Check,
  ChevronRight,
  GraduationCap,
  Languages,
  List,
  LocateFixed,
  RefreshCw,
  ShieldCheck,
  Ticket,
  Wallet,
  X,
} from 'lucide-react'
import {
  act,
  activities,
  clock,
  date,
  hours,
  money,
  midnight,
  price,
  project,
  roles,
  timeNow,
  today,
  uid,
  type Booking,
  type Data,
  type FormDataMap,
} from '../../lib/model'
import Staff from '../staff'
import { Logo, Method, Modal } from '../shared'
import { demoMember, lessonsFor, practiceDay, type StaffRole } from './lessons'
import './training.css'

const profiles = [
  {
    role: 'cashier',
    icon: Ticket,
    title: 'Cashier',
    ur: 'Counter par booking, payment, member rewards aur receipt.',
    detail: 'Counter bookings, payments, rewards and receipts.',
  },
  {
    role: 'admin',
    icon: Wallet,
    title: 'Admin',
    ur: 'Booking approve karna, waqt badalna, events aur roz ka hisaab.',
    detail: 'Approvals, schedule changes, events and daily accounts.',
  },
  {
    role: 'owner',
    icon: ShieldCheck,
    title: 'Owner',
    ur: 'Counter ke saare kaam, refund, rates aur booking ki settings.',
    detail: 'All desk tasks, refunds, rates and booking rules.',
  },
] as const
export default function Training() {
  const [role, setRole] = useState<StaffRole>()
  const [urdu, translate] = useState(false)
  useEffect(() => {
    const query = new URLSearchParams(location.search).get('role')
    const selected = roles.find((r) => r === query)
    if (selected) setRole(selected)
  }, [])
  const choose = (next?: StaffRole) => {
    setRole(next)
    window.history.replaceState(
      window.history.state,
      '',
      '/staff-demo' + (next ? '?role=' + next : ''),
    )
  }
  if (role)
    return (
      <Course
        key={role}
        role={role}
        urdu={urdu}
        toggle={() => translate(!urdu)}
        leave={() => choose()}
      />
    )
  return (
    <main className="trainingLobby">
      <nav>
        <a href="/" aria-label="Star Premium Sports Hub">
          <Logo />
        </a>
        <a href="/?staff=bookings">
          <ArrowLeft size={16} /> Staff login
        </a>
      </nav>
      <div className="practiceHero">
        <img src="/pitch.webp" alt="Indoor cricket nets" />
        <div>
          <span>
            <GraduationCap size={19} /> STAFF TRAINING
          </span>
          <h1>{urdu ? 'Apni shift ki practice karein' : 'Practise a shift'}</h1>
          <p>
            {urdu
              ? 'Apna role chunein aur sample bookings ke saath seekhein. Password ki zaroorat nahi. Asli bookings bilkul mehfooz hain.'
              : 'Choose a role and try the dashboard with sample bookings. No password needed. Nothing you do here changes the live site.'}
          </p>
          <button onClick={() => translate(!urdu)}>
            <Languages size={17} />{' '}
            {urdu ? 'Guide in English' : 'Roman Urdu guide'}
          </button>
        </div>
      </div>
      <div className="practiceRoles">
        {profiles.map(({ role: r, title, icon: Icon, detail, ur }) => (
          <button key={r} onClick={() => choose(r)}>
            <span>
              <Icon size={23} />
              <small>{lessonsFor(r).length} lessons</small>
            </span>
            <b>{title}</b>
            <p>{urdu ? ur : detail}</p>
            <strong>
              {urdu ? 'Practice shuru karein' : 'Start practice'}{' '}
              <ArrowRight size={18} />
            </strong>
          </button>
        ))}
      </div>
      <p className="trainingNote">
        {urdu
          ? 'Sirf misaali naam aur number likhein. Demo band ya refresh karne par practice ka data khatam ho jata hai.'
          : 'Use fictional details only. Practice data disappears when you leave or reload.'}
      </p>
    </main>
  )
}

function Course({
  role,
  urdu,
  toggle,
  leave,
}: {
  role: StaffRole
  urdu: boolean
  toggle: () => void
  leave: () => void
}) {
  const all = lessonsFor(role)
  const [index, setIndex] = useState(0),
    [rev, bump] = useState(0)
  const [data, setData] = useState(practiceDay)
  const [done, setDone] = useState<string[]>([])
  const [menu, setMenu] = useState(false)
  const [error, setError] = useState('')
  const [counter, openCounter] = useState<number>()
  const [receipt, select] = useState('')
  const [unread, read] = useState(['DEMO-REQUEST'])
  const area = useRef<HTMLDivElement>(null)
  const lesson = all[index]
  const [summary, finish] = useState(false)
  const mark = (action: string) =>
    setDone((list) => (list.includes(action) ? list : [...list, action]))
  const go = (i: number) => {
    setIndex(i)
    bump((n) => n + 1)
    select('')
    setError('')
    setMenu(false)
    finish(false)
  }
  function reset() {
    if (
      !confirm(
        'Reset all sample bookings and lesson progress for this practice session?',
      )
    )
      return
    setData(practiceDay())
    setDone([])
    read(['DEMO-REQUEST'])
    go(0)
  }
  function locate() {
    setError('')
    if (lesson.id === 'alerts') {
      area.current?.querySelector<HTMLButtonElement>('.alertBell')?.click()
      return
    }
    const element = area.current?.querySelector<HTMLElement>(lesson.target)
    if (!element) {
      go(index)
      requestAnimationFrame(() => {
        const el = area.current?.querySelector<HTMLElement>(lesson.target)
        if (el) highlight(el)
        else
          setError(
            urdu
              ? 'Is kaam ko dobara karne ke liye Lessons mein Reset demo chunein.'
              : 'This example has changed. Choose Reset demo under Lessons to practise it again.',
          )
      })
      return
    }
    highlight(element)
  }
  function highlight(el: HTMLElement) {
    el.scrollIntoView({
      block: el.offsetHeight > innerHeight * 0.65 ? 'start' : 'center',
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'instant'
        : 'smooth',
    })
    el.classList.add('trainingTarget')
    setTimeout(() => el.classList.remove('trainingTarget'), 3200)
  }
  // All practice mutations go through the same local domain rules as the counter.
  // The demo never uses the live transport, stored accounts or the push API.
  async function send(f: FormDataMap, after?: (b?: Booking) => void) {
    if (f.action === 'logout') {
      leave()
      return
    }
    try {
      const draft = structuredClone(data)
      const linked = f.memberCode ? demoMember : undefined
      if (linked && (f.memberCode !== linked.id || f.phone !== linked.phone))
        throw Error('Use the demo member ID and matching phone number.')
      const slip = act(draft, f, role, timeNow(), linked)
      setError('')
      setData(draft)
      mark(f.action === 'payment' && f.refund ? 'refund' : String(f.action))
      after?.(slip)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Review the sample details.')
    }
  }
  const completed = done.includes(lesson.id)
  const count = all.filter((l) => done.includes(l.id)).length
  const guide = (
    <section aria-label="Lesson guide" className="lessonGuide noPrint">
      <div className="lessonHeader">
        <span>
          {urdu ? 'Sabaq' : 'Lesson'} {index + 1} / {all.length}
        </span>
        {completed && (
          <strong>
            <Check size={15} /> {urdu ? 'Mukammal' : 'Practised'}
          </strong>
        )}
        <button onClick={toggle}>
          <Languages size={16} /> {urdu ? 'English' : 'Roman Urdu'}
        </button>
      </div>
      <h2>{lesson.title}</h2>
      <p>{urdu ? lesson.ur : lesson.en}</p>
      <div className="lessonFooter">
        <button
          aria-label="Previous lesson"
          disabled={!index}
          onClick={() => go(index - 1)}
        >
          <ArrowLeft size={17} />
        </button>
        <button onClick={locate}>
          <LocateFixed size={16} />
          {urdu ? 'Dikhayein' : 'Show me'}
        </button>
        <button
          onClick={() =>
            index === all.length - 1 ? finish(true) : go(index + 1)
          }
        >
          {index === all.length - 1
            ? urdu
              ? 'Nateeja'
              : 'Review'
            : urdu
              ? 'Agla sabaq'
              : 'Next lesson'}{' '}
          <ArrowRight size={16} />
        </button>
      </div>
    </section>
  )
  return (
    <main className="practiceMode" ref={area}>
      <nav className="practiceBar noPrint">
        <button onClick={() => setMenu(true)}>
          <List size={18} /> Lessons{' '}
          <span>
            {count}/{all.length}
          </span>
        </button>
        <b>
          <GraduationCap size={18} /> <span>{role} · </span>Practice only
        </b>
        <button onClick={leave}>
          <X size={18} /> Exit<span> demo</span>
        </button>
      </nav>
      <div className="workspace trainingDesk">
        <Staff
          key={rev}
          view={project(data, role)}
          demo={true}
          fromAlert={false}
          unread={unread}
          dismiss={(id) =>
            read((current) => (id ? current.filter((x) => x !== id) : []))
          }
          send={send}
          busy={false}
          error={error}
          close={leave}
          exit={leave}
          book={(time) => {
            setError('')
            openCounter(time ?? midnight(today()) + 24 + 10)
          }}
          sync="ok"
          refresh={() => setError('')}
          clearError={() => setError('')}
          practice={{
            tab: receipt ? 'Bookings' : lesson.tab || 'Bookings',
            selected: receipt || (lesson.ref ? 'DEMO-' + lesson.ref : ''),
            guide,
            done: mark,
            alerts: (
              <SampleAlerts
                owner={role === 'owner'}
                onTest={() => mark('alerts')}
              />
            ),
          }}
        />
      </div>
      {counter !== undefined && (
        <PracticeBooking
          data={data}
          start={counter}
          error={error}
          close={() => {
            setError('')
            openCounter(undefined)
          }}
          save={(f) =>
            send(f, (b) => {
              if (b) {
                openCounter(undefined)
                select(b.id)
                bump((n) => n + 1)
              }
            })
          }
        />
      )}
      {(menu || summary) && (
        <Modal
          title={summary ? 'Practice review' : 'Practice lessons'}
          close={() => {
            setMenu(false)
            finish(false)
          }}
        >
          <div className="practiceMenu">
            <b>
              {role} · {count} of {all.length} practised
            </b>
            <progress max={all.length} value={count} />
            <p>
              {count === all.length
                ? 'All tasks practised. You can repeat a lesson or choose another role.'
                : 'Pick a lesson to open its screen. A tick appears when you try the task.'}
            </p>
            <div className="courseTools">
              <button onClick={leave}>
                <ArrowLeft size={15} /> Change role
              </button>
              <button onClick={reset}>
                <RefreshCw size={15} /> Reset demo
              </button>
            </div>
            {all.map((l, i) => (
              <button
                key={l.id}
                aria-current={i === index ? 'step' : undefined}
                onClick={() => go(i)}
              >
                <span>
                  {done.includes(l.id) ? (
                    <Check size={17} aria-label="Practised" />
                  ) : (
                    i + 1
                  )}
                </span>
                {l.title}
                <ChevronRight size={16} />
              </button>
            ))}
          </div>
        </Modal>
      )}
    </main>
  )
}
function SampleAlerts({
  onTest,
  owner,
}: {
  onTest: () => void
  owner: boolean
}) {
  const [enabled, set] = useState(false),
    [tested, show] = useState(false)
  return (
    <section className="sampleAlerts">
      <b>
        <BellRing size={17} /> Mobile alerts · Practice
      </b>
      <p>
        This example stays on screen. It never asks for permission or sends a
        notification.
      </p>
      {!enabled ? (
        <button onClick={() => set(true)}>Enable sample alerts</button>
      ) : (
        <>
          <button
            onClick={() => {
              onTest()
              show(true)
            }}
          >
            Send sample test
          </button>
          <button
            onClick={() => {
              set(false)
              show(false)
            }}
          >
            Turn off
          </button>
        </>
      )}
      {tested && (
        <p role="status">
          Sample alert · New booking request from Star Juniors. Open Bookings to
          review.
        </p>
      )}
      {owner && (
        <small>
          In the live bell, Manage staff phones resets all registered phones for
          a selected role. Each phone must enable alerts again.
        </small>
      )}
    </section>
  )
}
function PracticeBooking({
  data,
  start,
  save,
  error,
  close,
}: {
  data: Data
  start: number
  save: (f: FormDataMap) => void
  error: string
  close: () => void
}) {
  const [a, choose] = useState(0),
    [qty, setQty] = useState(1),
    [duration, length] = useState(1)
  const [day, setDay] = useState(date(start)),
    [hour, setHour] = useState(start % 24)
  const [linked, link] = useState(false)
  const when = midnight(day) + hour
  const n = a ? qty : 1
  const total = day
    ? hours(when, duration).reduce(
        (v, h) => v + price(a, h, data.settings) * n,
        0,
      )
    : 0
  return (
    <Modal title="Practice booking" close={close}>
      <form
        className="practiceBooking"
        onSubmit={(e) => {
          e.preventDefault()
          const fields = Object.fromEntries(new FormData(e.currentTarget))
          save({
            ...fields,
            action: 'book',
            key: uid(),
            start: when,
            a,
            qty: n,
            duration,
            total,
          })
        }}
      >
        <p>Use sample details only. No reservation or money will be sent.</p>
        <label>
          Activity
          <select value={a} onChange={(e) => choose(+e.target.value)}>
            {activities.map((v, i) => (
              <option key={v} value={i}>
                {v}
              </option>
            ))}
          </select>
        </label>
        <label>
          Date
          <input
            type="date"
            min={today()}
            value={day}
            required
            onChange={(e) => setDay(e.target.value)}
          />
        </label>
        <div>
          <label>
            Start (PKT)
            <select value={hour} onChange={(e) => setHour(+e.target.value)}>
              {hours(0, 24).map((t) => (
                <option key={t} value={t}>
                  {clock(t)}
                </option>
              ))}
            </select>
          </label>
          <label>
            Hours
            <select value={duration} onChange={(e) => length(+e.target.value)}>
              {hours(1, 24).map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </label>
        </div>
        {a > 0 && (
          <label>
            Children
            <input
              type="number"
              value={qty}
              min={1}
              required
              onChange={(e) => setQty(+e.target.value)}
            />
          </label>
        )}
        <label className="check">
          <input
            type="checkbox"
            checked={linked}
            onChange={(e) => link(e.target.checked)}
          />
          Use demo member
        </label>
        <fieldset key={String(linked)}>
          <label>
            Booking name
            <input
              name="name"
              autoComplete="off"
              required
              defaultValue={linked ? demoMember.name : 'Practice XI'}
            />
          </label>
          <label>
            Mobile number
            <input
              name="phone"
              autoComplete="off"
              required
              defaultValue={linked ? demoMember.phone : '03000000007'}
            />
          </label>
          {linked && (
            <label>
              Member ID
              <input name="memberCode" required defaultValue={demoMember.id} />
            </label>
          )}
        </fieldset>
        <Method />
        {error && (
          <p role="alert" className="alert">
            {error}
          </p>
        )}
        <button className="primary full">
          Confirm practice booking · {money(total)}
        </button>
      </form>
    </Modal>
  )
}
