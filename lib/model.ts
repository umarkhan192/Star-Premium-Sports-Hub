export const activities = ['Indoor cricket', 'Slides', 'Jumping'] as const
export const methods = [
  'Cash in hand',
  'JazzCash',
  'Easypaisa',
  'Card',
] as const
export const roles = ['owner', 'admin', 'cashier'] as const
export type Role = (typeof roles)[number] | 'guest'
export type FormDataMap = Record<string, unknown>
export type Call = (data: FormDataMap) => Promise<ResponseData>
export const hour = 3600000
export const timeNow = () => Date.now() / hour + 5
export const date = (h: number) =>
  new Date(Math.round(h) * hour).toISOString().slice(0, 10)
export const midnight = (d: string) => Date.parse(d + 'T00:00:00Z') / hour
export const today = () => date(Math.floor(timeNow()))
export function stamp(h: number, long = false) {
  return new Date(h * hour).toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    ...(long ? { year: 'numeric' } : {}),
    timeZone: 'UTC',
  })
}
export function clock(h: number) {
  const t = h % 24
  return (t % 12 || 12) + (t >= 12 ? ' PM' : ' AM')
}
export function range(t: number, n: number) {
  return (
    clock(t) +
    ' – ' +
    clock(t + n) +
    (date(t) !== date(t + n) ? ' (+1 day)' : '')
  )
}
export function money(n: number) {
  return 'Rs. ' + n.toLocaleString('en-US')
}
export type Config = {
  day: number
  night: number
  slides: number
  jumping: number
  dayAt: number
  nightAt: number
  weekendDay?: number
  weekendNight?: number
  approval: boolean
}
export const defaults: Config = {
  day: 1000,
  night: 1600,
  slides: 150,
  jumping: 150,
  dayAt: 6,
  nightAt: 18,
  approval: true,
}
export const night = (t: number, c: Config) =>
  t % 24 < c.dayAt || t % 24 >= c.nightAt
export const price = (a: number, t: number, c: Config) => {
  if (a !== 0) return a === 1 ? c.slides : c.jumping
  const weekday = new Date(t * hour).getUTCDay()
  const weekend = weekday === 0 || weekday === 6
  return night(t, c)
    ? (weekend ? c.weekendNight ?? c.night : c.night)
    : (weekend ? c.weekendDay ?? c.day : c.day)
}
export type Game = {
  id: string
  title: string
  detail: string
  kind: string
  start: number
  duration: number
  block: boolean
}
export type Payment = {
  amount: number
  method: string
  by: Role
  at: number
  reference: string
  id: string
}
export type Member = { id: string; name: string; phone: string }
export type Booking = {
  memberId?: string
  earnedAt?: number
  reward?: { at: number; by: Role; returnedAt?: number }

  id: string
  key: string
  name: string
  phone: string
  at: number
  start: number
  duration: number
  a: number
  qty: number
  rates: number[]
  total: number
  status: 'Pending' | 'Confirmed' | 'Completed' | 'Cancelled'
  method: string
  payments: Payment[]
  by: Role
}
export type Expense = {
  at: number
  amount: number
  title: string
  by: Role
  method: string
}
export type Count = {
  at: number
  opening: number
  counted: number
  expected: number
  note: string
  by: Role
}
export type Data = {
  counts: Count[]
  settings: Config
  games: Game[]
  bookings: Booking[]
  expenses: Expense[]
}
export type View = Data & {
  taken: number[]
  role: Role
  member?: Member & { points: number; visits: Booking[] }
}
export type ResponseData = { view: View; slip?: Booking }
export const paid = (b: Booking) => b.payments.reduce((s, p) => s + p.amount, 0)
export const hours = (t: number, n: number) =>
  Array.from({ length: n }, (_, i) => t + i)
export function empty(): Data {
  return {
    counts: [],
    settings: { ...defaults },
    games: [],
    bookings: [],
    expenses: [],
  }
}
export function occupied(data: Data) {
  const t = data.bookings
    .filter((b) => !b.a && b.status !== 'Cancelled')
    .flatMap((b) => hours(b.start, b.duration))
  return t.concat(
    data.games
      .filter((g) => g.block)
      .flatMap((g) => hours(g.start, g.duration)),
  )
}
export const discount = (b: Booking) =>
  b.reward && b.reward.returnedAt == null ? 100 : 0
export function pointsFor(bookings: Booking[], id: string) {
  return bookings.reduce(
    (n, b) =>
      n +
      (b.memberId === id && b.a === 0
        ? (b.earnedAt != null ? 10 : 0) - discount(b)
        : 0),
    0,
  )
}
export function memberPhone(raw: unknown) {
  const phone = text(raw, 10, 22)
    .replace(/[ ()-]/g, '')
    .replace(/^\+?92/, '0')
  ensure(/^03\d{9}$/.test(phone), 'Enter a valid Pakistani mobile number.')
  return phone
}
function safeVisit(b: Booking) {
  return {
    ...b,
    key: '',
    payments: b.payments.map((p) => ({ ...p, reference: '' })),
  }
}
export function project(data: Data, role: Role, member?: Member): View {
  const personal =
    role === 'guest' && member
      ? {
          member: {
            id: member.id,
            name: member.name,
            phone: member.phone,
            points: pointsFor(data.bookings, member.id),
            visits: data.bookings
              .filter((b) => b.memberId === member.id)
              .map(safeVisit)
              .sort((a, b) => {
                const active = (b: Booking) =>
                  b.status === 'Confirmed' || b.status === 'Pending'
                if (active(a) !== active(b)) return active(a) ? -1 : 1
                return active(a) ? a.start - b.start : b.start - a.start
              }),
          },
        }
      : {}

  return {
    role,
    ...personal,
    counts: role === 'owner' || role === 'admin' ? data.counts || [] : [],
    settings: data.settings,
    games: data.games,
    taken: occupied(data),
    bookings:
      role === 'guest' ? [] : data.bookings.map((b) => ({ ...b, key: '' })),
    expenses: role === 'owner' || role === 'admin' ? data.expenses : [],
  }
}
function ensure(ok: unknown, msg: string): asserts ok {
  if (!ok) throw Error(msg)
}
function text(x: unknown, min = 1, max = 80) {
  ensure(
    typeof x === 'string' && x.trim().length >= min && x.trim().length <= max,
    'Check the required text fields.',
  )
  return x.trim()
}
function num(x: unknown, min: number, max: number) {
  ensure(
    typeof x === 'number' && Number.isSafeInteger(x) && x >= min && x <= max,
    'Please enter a valid whole number between ' + min + ' and ' + max + '.',
  )
  return x
}
function method(x: unknown) {
  ensure(
    methods.some((m) => m === x),
    'Choose a payment method.',
  )
  return String(x)
}
export const uid = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) =>
    n.toString(16).padStart(2, '0'),
  ).join('')
const code = (prefix: string) => prefix + '-' + uid().slice(0, 10).toUpperCase()
export function act(
  s: Data,
  f: FormDataMap,
  role: Role,
  now = timeNow(),
  member?: Member,
): Booking | undefined {
  const staff = roles.some((r) => r === role),
    manager = role === 'owner' || role === 'admin'
  if (f.action === 'view') return
  if (f.action === 'lookup') {
    const key = text(f.key, 32, 32)
    const b = s.bookings.find((b) => b.key === key)
    ensure(
      b && (!b.memberId || b.memberId === member?.id),
      'Booking not found on this device or server.',
    )
    return safeVisit(b)
  }
  if (f.action === 'book') {
    const key = text(f.key, 32, 32)
    ensure(/^[0-9a-f]{32}$/.test(key), 'Invalid booking request.')
    const existing = s.bookings.find((b) => b.key === key)
    if (existing) {
      ensure(
        existing.memberId === member?.id,
        'Booking belongs to a different account.',
      )
      return member ? safeVisit(existing) : existing
    }
    ensure(
      !('discount' in f || 'points' in f || 'memberId' in f || 'reward' in f),
      'Only staff can apply rewards after confirmation.',
    )
    if (f.expectedRole !== undefined)
      ensure(
        f.expectedRole === role,
        'Session changed. Review the booking again.',
      )
    if (!staff && f.expectedMember !== undefined)
      ensure(
        f.expectedMember === (member?.id || ''),
        'Account changed. Check your booking and sign in again.',
      )
    const start = num(f.start, Math.ceil(now), Math.floor(now) + 24 * 90)
    const duration = num(f.duration, 1, 24)
    const a = num(f.a, 0, 2),
      qty = a === 0 ? 1 : num(f.qty, 1, 999999)
    const times = hours(start, duration)
    if (!a) {
      const t = new Set(occupied(s))
      ensure(
        !times.some((x) => t.has(x)),
        'That time is taken. Please choose another slot.',
      )
    }
    const rates = times.map((t) => price(a, t, s.settings))
    const total = rates.reduce((sum, x) => sum + x * qty, 0)
    ensure(
      Number.isSafeInteger(total) && total === f.total,
      'Rates changed. Refresh and review the new total.',
    )
    const phone = member?.phone ?? text(f.phone, 10, 22).replace(/[ ()-]/g, '')
    ensure(
      /^(?:\+?92|0)3\d{9}$/.test(phone),
      'Enter a valid Pakistani mobile number.',
    )
    const b: Booking = {
      id: code('SH'),
      key,
      name: member?.name ?? text(f.name, 2),
      ...(member ? { memberId: member.id } : {}),
      phone,
      at: now,
      start,
      duration,
      a,
      qty,
      rates,
      total,
      status: !staff && s.settings.approval ? 'Pending' : 'Confirmed',
      method: method(f.method),
      payments: [],
      by: role,
    }
    s.bookings.unshift(b)
    return member ? safeVisit(b) : b
  }
  ensure(staff, 'Sign in to continue.')
  if (f.action === 'config') {
    ensure(role === 'owner', 'Owner access required.')
    const c = { ...s.settings }
    for (const k of ['day', 'night', 'slides', 'jumping'] as const)
      c[k] = num(f[k], 1, 1000000)
    c.dayAt = num(f.dayAt, 0, 22)
    c.nightAt = num(f.nightAt, c.dayAt + 1, 23)
    for (const k of ['weekendDay', 'weekendNight'] as const) {
      if (f[k] === null) delete c[k]
      else if (f[k] !== undefined) c[k] = num(f[k], 1, 1000000)
    }
    c.approval = f.approval === true
    s.settings = c
    return
  }
  if (f.action === 'publish') {
    ensure(manager, 'Manager access required.')
    const start = num(f.start, Math.ceil(now), Math.floor(now) + 24 * 365),
      duration = num(f.duration, 1, 24)
    const block = f.block === true,
      kind = f.kind === 'Tournament' ? 'Tournament' : 'Event'
    if (block) {
      const t = new Set(occupied(s))
      ensure(
        hours(start, duration).every((x) => !t.has(x)),
        'A booking or event already uses the ground at this time.',
      )
    }
    s.games.push({
      title: text(f.title, 2, 72),
      detail: text(f.detail, 0, 350),
      id: code('EV'),
      kind,
      start,
      duration,
      block,
    })
    return
  }
  if (f.action === 'unpublish') {
    ensure(manager, 'Manager access required.')
    s.games = s.games.filter((g) => g.id !== f.id)
    return
  }
  if (f.action === 'count') {
    ensure(manager, 'Manager access required.')
    const opening = num(f.opening, 0, 1e9),
      counted = num(f.counted, 0, 1e9)
    const day = Math.floor(now / 24) * 24
    const expected = opening + summary(s, day, day + 24).cash
    const note = text(f.note, expected === counted ? 0 : 3, 160)
    s.counts ??= []
    s.counts.unshift({ at: now, opening, counted, expected, note, by: role })
    return
  }
  if (f.action === 'expense') {
    ensure(manager, 'Manager access required.')
    s.expenses.unshift({
      at: now,
      by: role,
      title: text(f.title),
      amount: num(f.amount, 1, 1e8),
      method: method(f.method),
    })
    return
  }
  const b = s.bookings.find((b) => b.id === f.id)
  ensure(b && b.status !== 'Cancelled', 'Booking unavailable.')
  switch (f.action) {
    case 'reschedule': {
      ensure(manager && ['Pending', 'Confirmed'].includes(b.status), 'Manager access required for rescheduling.')
      ensure(b.start >= now, 'Only future bookings can be rescheduled.')
      const start = num(f.start, Math.ceil(now), Math.floor(now) + 24 * 90)
      if (!b.a) {
        const blocked = new Set(occupied({...s, bookings: s.bookings.filter(x => x.id !== b.id)}))
        ensure(!hours(start, b.duration).some(t => blocked.has(t)), 'That time is taken.')
      }
      b.start = start
      break
    }
    case 'redeem':
      ensure(
        b.status === 'Confirmed' && b.a === 0 && b.memberId,
        'Only confirmed member cricket bookings qualify.',
      )
      ensure(!b.reward, 'This booking already used a reward.')
      ensure(
        pointsFor(s.bookings, b.memberId) >= 100,
        'The member needs 100 points.',
      )
      ensure(b.total - paid(b) >= 100, 'At least Rs. 100 must still be due.')
      b.reward = { at: now, by: role }
      b.total -= 100
      break
    case 'confirm':
      ensure(
        manager && b.status === 'Pending',
        'Only a manager can approve a pending request.',
      )
      b.status = 'Confirmed'
      break
    case 'complete':
      ensure(
        b.status === 'Confirmed' && now >= b.start,
        'Check the start time and booking status.',
      )
      b.status = 'Completed'
      if (b.memberId && b.a === 0) b.earnedAt = now
      break
    case 'cancel':
      ensure(
        manager && b.status !== 'Completed',
        'Manager access required for cancellations.',
      )
      ensure(!paid(b), 'Refund the collected amount before cancelling.')
      if (b.reward && discount(b)) {
        b.reward.returnedAt = now
        b.total += 100
      }
      b.status = 'Cancelled'
      break
    case 'payment': {
      const id = text(f.tx, 32, 32)
      if (b.payments.some((p) => p.id === id)) break
      ensure(
        b.status === 'Confirmed' || b.status === 'Completed',
        'Approve this booking before taking payment.',
      )
      const m = method(f.method),
        refund = f.refund === true
      if (refund) {
        ensure(role === 'owner', 'Only the owner can record a refund.')
        ensure(
          b.status !== 'Completed',
          'Refunds are for cancellations before completion.',
        )
      }
      const available = b.payments
        .filter((p) => p.method === m)
        .reduce((s, p) => s + p.amount, 0)
      const n = num(f.amount, 1, refund ? available : b.total - paid(b))
      const reference = text(
        f.reference,
        m === methods[0] && !refund ? 0 : 2,
        90,
      )
      if (m !== methods[0] && !refund)
        ensure(
          !s.bookings.some((x) =>
            x.payments.some(
              (p) =>
                p.method === m &&
                p.reference.toLowerCase() === reference.toLowerCase(),
            ),
          ),
          'That payment reference has already been used.',
        )
      b.payments.push({
        id,
        method: m,
        at: now,
        by: role,
        amount: refund ? -n : n,
        reference,
      })
      break
    }
    default:
      throw Error('Unknown action.')
  }
  return { ...b, key: '' }
}
export function summary(s: Data, from: number, to: number) {
  const inside = (n: number) => n >= from && n < to
  const bookings = s.bookings.filter(
    (b) => inside(b.start) && b.status !== 'Cancelled',
  )
  const payments = s.bookings
    .flatMap((b) => b.payments)
    .filter((p) => inside(p.at))
  const expenses = s.expenses.filter((e) => inside(e.at))
  const sales = bookings.reduce(
    (n, b) => n + (b.status === 'Completed' ? b.total : 0),
    0,
  )
  const costs = expenses.reduce((n, e) => n + e.amount, 0)
  const net = payments.reduce((n, p) => n + p.amount, 0)
  const due = bookings.reduce((n, b) => n + b.total - paid(b), 0)
  const cash =
    payments
      .filter((p) => p.method === methods[0])
      .reduce((n, p) => n + p.amount, 0) -
    expenses
      .filter((e) => e.method === methods[0])
      .reduce((n, e) => n + e.amount, 0)
  const counts = (s.counts || []).filter((x) => inside(x.at))
  return { bookings, payments, expenses, sales, costs, net, due, cash, counts }
}

// Calendar and reporting use the same integer PKT hours as the booking API.
export function findOpening(
  taken: Set<number>,
  a: number,
  earliest: number,
  duration: number,
  end: number,
  c: Config,
  period = 'All',
) {
  for (let t = Math.ceil(earliest); t < end; t++) {
    if (period !== 'All' && night(t, c) !== (period === 'Night')) continue
    if (a || hours(t, duration).every((h) => !taken.has(h))) return t
  }
  return null
}

export function groundDay(data: Data, day: number) {
  const timeline = hours(day, 24).map((t) => {
    const booking = data.bookings.find(
      (b) =>
        b.a === 0 &&
        b.status !== 'Cancelled' &&
        b.start <= t &&
        t < b.start + b.duration,
    )
    const event = data.games.find(
      (g) => g.block && g.start <= t && t < g.start + g.duration,
    )
    return { t, booking, event }
  })
  const reserved = timeline.filter((h) => h.booking).length
  const events = timeline.filter((h) => h.event).length
  return { timeline, reserved, events }
}

export function trend(data: Data, endDay: number, count: number) {
  const first = endDay - (count - 1) * 24
  const days = hours(0, count).map((i) => ({
    day: first + i * 24,
    sales: 0,
    net: 0,
  }))
  const bucket = (t: number) => days[Math.floor((t - first) / 24)]
  for (const b of data.bookings) {
    const day = bucket(b.start)
    if (day && b.status === 'Completed') day.sales += b.total
    for (const p of b.payments) {
      const payDay = bucket(p.at)
      if (payDay) payDay.net += p.amount
    }
  }
  return days
}
