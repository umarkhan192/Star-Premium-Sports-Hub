import 'server-only'
import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
  randomUUID,
  ECDH,
} from 'node:crypto'
import { sendNotification, type PushSubscription } from 'web-push'
import type { PoolClient } from 'pg'
import { database } from './database'
import {
  roles,
  type Role,
  type Booking,
  stamp,
  range,
  activities,
} from './model'

type Staff = Exclude<Role, 'guest'>
export const deviceCookie = 'star-push-device'
const field = '_starPushV1'
type Document = { [field]?: string }
type Device = {
  id: string
  role: Staff
  version: string
  sub: PushSubscription
  created: number
  lastTest?: number
}
type Config = { publicKey: string; privateKey: string; sealKey: string }
const MAX_DEVICES = 6
type Message = {
  event: 'booking' | 'test'
  tag: string
  title: string
  body: string
}
export class PushIssue extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message)
  }
}
function config(): Config {
  const value = JSON.parse(process.env.STAR_WEB_PUSH || '{}')
  if (
    !value?.publicKey ||
    !value?.privateKey ||
    !value?.sealKey ||
    Buffer.from(value.sealKey, 'base64url').length !== 32
  )
    throw new PushIssue(503, 'Mobile notifications are not configured yet.')
  return value
}
function staff(role: unknown): role is Staff {
  return typeof role === 'string' && roles.some((r) => r === role)
}
function credentialVersion(role: Staff) {
  const hash = JSON.parse(process.env.STAFF_CREDENTIALS_JSON || '{}')[role]
    ?.hash
  return typeof hash === 'string' && hash
    ? createHash('sha256').update(hash).digest('hex')
    : ''
}

// Private metadata stays sealed in the existing locked hub document.
// Only this server module reads the endpoints. Never return one to another device.
function devices(doc: Document): Device[] {
  const raw = doc[field]
  if (!raw) return []
  const buf = Buffer.from(raw, 'base64url')
  const decipher = createDecipheriv(
    'aes-256-gcm',
    Buffer.from(config().sealKey, 'base64url'),
    buf.subarray(0, 12),
  )
  decipher.setAAD(Buffer.from(field))
  decipher.setAuthTag(buf.subarray(12, 28))
  const data = Buffer.concat([
    decipher.update(buf.subarray(28)),
    decipher.final(),
  ])
  const entries: Device[] = JSON.parse(data.toString('utf8'))
  return entries.filter(
    (d) =>
      staff(d.role) && d.version && d.version === credentialVersion(d.role),
  )
}
function store(doc: Document, list: Device[]) {
  if (!list.length) {
    delete doc[field]
    return
  }
  const iv = randomBytes(12)
  const cipher = createCipheriv(
    'aes-256-gcm',
    Buffer.from(config().sealKey, 'base64url'),
    iv,
  )
  cipher.setAAD(Buffer.from(field))
  const payload = Buffer.concat([
    cipher.update(JSON.stringify(list), 'utf8'),
    cipher.final(),
  ])
  doc[field] = Buffer.concat([iv, cipher.getAuthTag(), payload]).toString(
    'base64url',
  )
}
export function hasPushPhones(doc: object) {
  return field in doc
}
export function removePhone(
  doc: object,
  id: string | undefined,
  nextRole: Role,
) {
  const source = doc as Document
  if (!id || !source[field]) return false
  try {
    const list = devices(source)
    if (!list.some((d) => d.id === id && d.role !== nextRole)) return false
    store(
      source,
      list.filter((d) => d.id !== id),
    )
    return true
  } catch {
    // Sign-out must still succeed if the notification service is misconfigured.
    console.error('STAFF_PUSH_REVOKE_FAILED')
    return false
  }
}

function validKey(s: unknown, bytes: number): s is string {
  return (
    typeof s === 'string' &&
    /^[A-Za-z0-9_-]+$/.test(s) &&
    s.length < 96 &&
    Buffer.from(s, 'base64url').length === bytes &&
    Buffer.from(s, 'base64url').toString('base64url') === s
  )
}
function provider(endpoint: unknown): endpoint is string {
  if (
    typeof endpoint !== 'string' ||
    endpoint.length > 2048 ||
    !URL.canParse(endpoint)
  )
    return false
  const u = new URL(endpoint)
  if (
    u.protocol !== 'https:' ||
    u.username ||
    u.password ||
    u.port ||
    u.hash ||
    u.href !== endpoint
  )
    return false
  switch (u.hostname) {
    case 'fcm.googleapis.com':
      return /^\/(fcm\/send|wp)\/[\w:.-]+$/.test(u.pathname)
    case 'web.push.apple.com':
      return /^\/[\w.-]+$/.test(u.pathname)
    case 'updates.push.services.mozilla.com':
      return /^\/wpush\/v[12]\/[\w.-]+$/.test(u.pathname)
    default:
      return (
        /^([a-z0-9-]+\.)+notify\.windows\.com$/.test(u.hostname) &&
        u.pathname === '/w/' &&
        u.searchParams.has('token')
      )
  }
}
function subscription(input: unknown): PushSubscription {
  const sub = input as Partial<PushSubscription> | undefined
  const p = sub?.keys?.p256dh,
    a = sub?.keys?.auth
  if (!provider(sub?.endpoint) || !validKey(p, 65) || !validKey(a, 16)) {
    throw new PushIssue(
      400,
      'Unsupported subscription. Use Chrome, Safari or Firefox on your phone.',
    )
  }
  try {
    const bytes = Buffer.from(p, 'base64url')
    if (bytes[0] !== 4) throw Error()
    ECDH.convertKey(bytes, 'prime256v1')
  } catch {
    throw new PushIssue(400, 'Invalid subscription. Please enable again.')
  }
  return { endpoint: sub.endpoint, keys: { p256dh: p, auth: a } }
}
type Reply = {
  publicKey: string
  enabled: boolean
  count: number
  summaries?: { role: Staff; count: number }[]
}
type Result = { reply: Reply; cookie?: string; test?: Device }
async function save(db: PoolClient, doc: Document) {
  const res = await db.query('UPDATE star_hub.hub SET content=$1 WHERE id=1', [
    JSON.stringify(doc),
  ])
  if (res.rowCount !== 1) throw Error('Could not update devices')
}
async function locked<T>(fn: (db: PoolClient, doc: Document) => Promise<T>) {
  const db = await database().connect()
  try {
    await db.query('BEGIN')
    const row = (
      await db.query('SELECT content FROM star_hub.hub WHERE id=1 FOR UPDATE')
    ).rows[0]
    if (!row) throw Error()
    const answer = await fn(db, JSON.parse(String(row.content)))
    await db.query('COMMIT')
    return answer
  } catch (e) {
    await db.query('ROLLBACK').catch(() => {})
    throw e
  } finally {
    db.release()
  }
}
export async function manage(
  session: string,
  cookie: string,
  input: Record<string, unknown>,
): Promise<Result> {
  return locked(async (db, doc) => {
    const now = Date.now()
    const row = (
      await db.query(
        'SELECT role FROM star_hub.sessions WHERE token=$1 AND "untilMs">$2',
        [session, now],
      )
    ).rows[0]
    if (!staff(row?.role))
      throw new PushIssue(401, 'Sign in to your staff account again.')
    const role: Staff = row.role
    if (input.expectedRole !== role)
      throw new PushIssue(409, 'Your sign-in changed. Reload the dashboard.')
    const version = credentialVersion(role)
    if (!version) throw new PushIssue(503, 'Staff setup is incomplete.')
    const { publicKey } = config()
    let list = devices(doc)
    const mine = list.find((d) => d.id === cookie && d.role === role)
    let nextCookie: string | undefined
    let test: Device | undefined
    const op = input.op
    if (op === 'enable') {
      const sub = subscription(input.subscription)
      const previous = list.find(
        (d) => d.id === cookie || d.sub.endpoint === sub.endpoint,
      )
      list = list.filter(
        (d) => d.id !== cookie && d.sub.endpoint !== sub.endpoint,
      )
      if (list.filter((d) => d.role === role).length >= MAX_DEVICES)
        throw new PushIssue(
          409,
          'Device limit reached. Ask the owner to reset this role’s phones.',
        )
      nextCookie = randomUUID()
      list.push({
        id: nextCookie,
        role,
        version,
        sub,
        created: now,
        lastTest: previous?.lastTest,
      })
    } else if (op === 'disable') {
      list = list.filter((d) => d.id !== cookie)
      nextCookie = ''
    } else if (op === 'test') {
      if (!mine || input.endpoint !== mine.sub.endpoint)
        throw new PushIssue(409, 'Please enable this phone again.')
      if (now - (mine.lastTest || 0) < 30000)
        throw new PushIssue(429, 'Please wait 30 seconds between tests.')
      mine.lastTest = now
      test = mine
    } else if (op === 'reset') {
      if (role !== 'owner' || !staff(input.target))
        throw new PushIssue(403, 'Owner access required.')
      list = list.filter((d) => d.role !== input.target)
      if (role === input.target) nextCookie = ''
    } else if (op !== 'status') throw new PushIssue(400, 'Invalid operation.')
    if (op !== 'status') {
      store(doc, list)
      await save(db, doc)
    }
    return {
      cookie: nextCookie,
      test,
      reply: {
        publicKey,
        enabled: list.some(
          (d) =>
            d.id === (nextCookie ?? cookie) &&
            d.role === role &&
            (op === 'enable' || d.sub.endpoint === input.endpoint),
        ),
        count: list.filter((d) => d.role === role).length,
        summaries:
          role === 'owner'
            ? roles.map((r) => ({
                role: r,
                count: list.filter((d) => d.role === r).length,
              }))
            : undefined,
      },
    }
  })
}
async function sendOne(d: Device, message: Message) {
  const { publicKey, privateKey } = config()
  if (!provider(d.sub.endpoint)) return 'gone'
  for (let i = 0; i < 2; i++) {
    try {
      await sendNotification(d.sub, JSON.stringify(message), {
        TTL: message.event === 'test' ? 90 : 3600,
        urgency: 'high',
        timeout: 4500,
        vapidDetails: {
          publicKey,
          privateKey,
          subject: 'https://star-premium-sports-hub.vercel.app/',
        },
      })
      return 'sent'
    } catch (e) {
      const status = (e as { statusCode?: number })?.statusCode
      if (status === 404 || status === 410) return 'gone'
      if (!i && status && status >= 500 && status < 600) {
        await new Promise((resolve) => setTimeout(resolve, 550))
        continue
      }
      console.warn(
        'STAFF_PUSH_NOT_ACCEPTED',
        Number.isInteger(status) ? status : 'unreachable',
      )
      return 'failed'
    }
  }
  return 'failed'
}
async function prune(ids: string[]) {
  if (!ids.length) return
  await locked(async (db, doc) => {
    const list = devices(doc)
    const keep = list.filter((d) => !ids.includes(d.id))
    if (keep.length !== list.length) {
      store(doc, keep)
      await save(db, doc)
    }
  })
}
export async function testPhone(phone: Device) {
  const outcome = await sendOne(phone, {
    event: 'test',
    tag: 'test',
    title: 'Star Premium Sports Hub',
    body: 'Test alert. This phone can receive new booking notifications.',
  })
  if (outcome === 'gone') {
    await prune([phone.id])
    throw new PushIssue(
      410,
      'Subscription expired. Enable mobile alerts again.',
    )
  }
  if (outcome !== 'sent')
    throw new PushIssue(
      502,
      'Push service did not accept this test. Please try again.',
    )
}
export async function notifyBooking(booking: Booking) {
  try {
    // No network request while the booking transaction holds the row lock.
    const row = (
      await database().query('SELECT content FROM star_hub.hub WHERE id=1')
    ).rows[0]
    const list = devices(JSON.parse(String(row.content)))
    if (!list.length) return
    const payload: Message = {
      event: 'booking',
      tag: randomUUID(),
      title:
        booking.status === 'Pending'
          ? 'New booking request'
          : 'New confirmed booking',
      body:
        activities[booking.a] +
        ' · ' +
        stamp(booking.start) +
        ' · ' +
        range(booking.start, booking.duration) +
        ' PKT',
    }
    const result = await Promise.allSettled(
      list.map((d) => sendOne(d, payload)),
    )
    const expired = list.filter((_, i) => {
      const r = result[i]
      return r.status === 'fulfilled' && r.value === 'gone'
    })
    await prune(expired.map((d) => d.id))
  } catch {
    console.error('STAFF_PUSH_DELIVERY_FAILED')
  }
}
