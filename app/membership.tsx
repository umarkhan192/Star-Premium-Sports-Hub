import { useState } from 'react'
import { ArrowRight, ChevronRight, Eye, EyeOff, LogOut } from 'lucide-react'
import {
  type Booking,
  type FormDataMap,
  type View,
  activities,
  paid,
  stamp,
  range,
  money,
  discount,
  pointsFor,
} from '../lib/model'
type Account = NonNullable<View['member']>
export function MemberForm({
  join,
  change,
  busy,
  submit,
  demo,
  error,
}: {
  join: boolean
  change: () => void
  busy: boolean
  submit: (f: FormDataMap) => void
  demo: boolean
  error: string
}) {
  const [visible, show] = useState(false)
  return (
    <div className="memberForm">
      <p>
        Earn 10 points per completed cricket booking. Ask staff for Rs. 100 off
        when you reach 100 points.
      </p>
      {demo ? (
        <>
          <p className="demoNote">
            Explore a sample account with fictional bookings. Sign up in the
            local app to create your own account.
          </p>
          <button
            className="primary full"
            onClick={() => submit({ action: 'demoMember' })}
          >
            Explore member account <ArrowRight size={18} />
          </button>
        </>
      ) : (
        <form
          key={String(join)}
          onSubmit={(e) => {
            e.preventDefault()
            const f = Object.fromEntries(new FormData(e.currentTarget))
            submit({ ...f, action: join ? 'join' : 'memberLogin' })
          }}
        >
          {join && (
            <label>
              Full name
              <input
                name="name"
                required
                minLength={2}
                maxLength={80}
                autoComplete="name"
                placeholder="Your full name"
              />
            </label>
          )}
          <label>
            Mobile number
            <input
              type="tel"
              inputMode="tel"
              name="phone"
              required
              placeholder="03XX XXXXXXX"
              autoComplete="username"
              maxLength={22}
            />
          </label>
          <label>
            Password
            <span className="password">
              <input
                name="password"
                required
                minLength={8}
                maxLength={128}
                type={visible ? 'text' : 'password'}
                autoComplete={join ? 'new-password' : 'current-password'}
                placeholder={join ? 'At least 8 characters' : 'Your password'}
              />
              <button
                type="button"
                aria-label={visible ? 'Hide password' : 'Show password'}
                onClick={() => show(!visible)}
              >
                {visible ? <EyeOff /> : <Eye />}
              </button>
            </span>
          </label>
          {join && (
            <small>
              Use your own number. This local version has no SMS verification or
              password reset.
            </small>
          )}
          {error && (
            <p role="alert" className="alert">
              {error}
            </p>
          )}
          <button disabled={busy} className="primary full">
            {busy ? 'Please wait…' : join ? 'Create account' : 'Sign in'}{' '}
            <ArrowRight size={18} />
          </button>
          <button
            disabled={busy}
            type="button"
            className="switchAuth"
            onClick={() => {
              show(false)
              change()
            }}
          >
            {join ? 'Already a member? Sign in' : 'New here? Create an account'}
          </button>
        </form>
      )}
    </div>
  )
}
export function MemberPage({
  m,
  open,
  leave,
  book,
  busy,
  error,
}: {
  m: Account
  open: (b: Booking) => void
  leave: () => void
  book: () => void
  busy: boolean
  error: string
}) {
  const [history, set] = useState(false)
  const logs = m.visits
    .flatMap((b) => {
      const rows: { label: string; n: number; id: string; at: number }[] = []
      if (b.earnedAt != null)
        rows.push({ label: 'Cricket visit', n: 10, id: b.id, at: b.earnedAt })
      if (b.reward)
        rows.push({
          label: 'Rs. 100 discount',
          n: -100,
          id: b.id,
          at: b.reward.at,
        })
      if (b.reward?.returnedAt != null)
        rows.push({
          label: 'Cancelled booking',
          n: 100,
          id: b.id,
          at: b.reward.returnedAt,
        })
      return rows
    })
    .sort((a, b) => b.at - a.at)
  return (
    <div className="memberPage">
      <div className="memberName">
        <div>
          <h3>{m.name}</h3>
          <small>{m.phone}</small>
        </div>
        <button className="textButton" onClick={leave} disabled={busy}>
          Sign out <LogOut />
        </button>
      </div>
      {error && (
        <p role="alert" className="alert">
          {error}
        </p>
      )}
      <section className="balance">
        <div>
          <strong>{m.points}</strong> points
        </div>
        <small>Member ID · {m.id}</small>
        <progress
          value={Math.min(m.points, 100)}
          max="100"
          aria-label="Points towards a discount"
        />
        <p>
          {m.points >= 100
            ? 'Rs. 100 off is available. Ask staff before paying.'
            : 100 - m.points + ' more points for Rs. 100 off indoor cricket.'}
        </p>
      </section>
      <p>
        Each completed cricket booking earns 10 points. Staff can apply one Rs.
        100 discount per booking for 100 points.
      </p>
      <button className="primary full" onClick={book}>
        Book cricket <ArrowRight size={18} />
      </button>
      <div className="recordTabs">
        <button aria-pressed={!history} onClick={() => set(false)}>
          My bookings
        </button>
        <button aria-pressed={history} onClick={() => set(true)}>
          Points history
        </button>
      </div>
      {history ? (
        logs.length ? (
          logs.map((r) => (
            <div key={r.id + r.label} className="memberRow">
              <span>
                {r.label}
                <small>
                  {stamp(Math.floor(r.at))} · {r.id}
                </small>
              </span>
              <b>
                {r.n > 0 ? '+' : ''}
                {r.n}
              </b>
            </div>
          ))
        ) : (
          <p>Points will appear after your first completed match.</p>
        )
      ) : m.visits.length ? (
        m.visits.map((b) => (
          <button className="memberRow" key={b.id} onClick={() => open(b)}>
            <span>
              {activities[b.a]} · {stamp(b.start)}
              <small>
                {range(b.start, b.duration)} · {b.status}
              </small>
            </span>
            <b>{money(b.total)}</b>
            <ChevronRight size={16} />
          </button>
        ))
      ) : (
        <p>Your first member booking will appear here.</p>
      )}
    </div>
  )
}
export function StaffReward({
  b,
  v,
  apply,
  busy,
}: {
  b: Booking
  v: View
  apply: () => void
  busy: boolean
}) {
  if (!b.memberId || b.a !== 0) return null
  const points = pointsFor(v.bookings, b.memberId)
  const due = b.total - paid(b)
  const ready =
    b.status === 'Confirmed' && !b.reward && points >= 100 && due >= 100
  return (
    <section className="staffReward">
      <div>
        <b>{points} points</b>
        <small>{b.memberId}</small>
      </div>
      {discount(b) ? (
        <p>Rs. 100 off · 100 points used by {b.reward?.by}</p>
      ) : b.reward ? (
        <p>100 points returned on cancellation.</p>
      ) : b.status === 'Pending' ? (
        <p>Approve this request before redeeming points.</p>
      ) : b.status === 'Confirmed' ? (
        ready ? (
          <button
            className="dark full"
            disabled={busy}
            onClick={() => {
              if (
                confirm(
                  'Use 100 points for Rs. 100 off this match? New balance due is ' +
                    money(due - 100) +
                    '.',
                )
              )
                apply()
            }}
          >
            Apply Rs. 100 off · 100 pts
          </button>
        ) : (
          <p>
            {points < 100
              ? 100 - points + ' more points needed for a discount.'
              : 'At least Rs. 100 must still be due.'}
          </p>
        )
      ) : null}
      {b.earnedAt != null && (
        <small>+10 points for completing this booking.</small>
      )}
    </section>
  )
}
