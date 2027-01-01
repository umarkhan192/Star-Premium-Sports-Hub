import { after } from 'next/server'
import { deviceCookie, hasPushPhones, notifyBooking, removePhone } from '../../../lib/staffPush'

import type { PoolClient } from 'pg'

async function queryOne(
  db: PoolClient,
  sql: string,
  ...values: unknown[]
) {
  const result = await db.query(sql, values)
  return result.rows[0]
}

async function execute(
  db: PoolClient,
  sql: string,
  ...values: unknown[]
) {
  await db.query(sql, values)
}
import { database } from '../../../lib/database'

import { scryptSync, timingSafeEqual, randomBytes } from 'node:crypto'
import { NextRequest, NextResponse } from 'next/server'
import {
  act,
  project,
  roles,
  empty,
  type Role,
  type Data,
  memberPhone,
  type Member,
} from '../../../lib/model'
export const runtime = 'nodejs'
function result(data: unknown, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: { 'Cache-Control': 'private, no-store' },
  })
}
export async function POST(req: NextRequest) {
  const origin = req.headers.get('origin')
  if (
    req.headers.get('x-hub') !== '1' ||
    (origin &&
      (!URL.canParse(origin) ||
        new URL(origin).host !== req.headers.get('host')))
  )
    return result({ error: 'Invalid origin.' }, 403)
  const raw = await req.text()
  if (raw.length > 5000) return result({ error: 'Request too large.' }, 413)
  let f
  try {
    f = JSON.parse(raw)
    if (!f || typeof f !== 'object') throw Error()
  } catch {
    return result({ error: 'Invalid form.' }, 400)
  }
  let db: PoolClient
  try {
    db = await database().connect()
  } catch (e) {
    console.error('DB_CONNECT_FAILED', {
        configured: Boolean(process.env.DATABASE_URL),
        caConfigured: Boolean(process.env.DATABASE_CA),
        code: (e as {code?: string})?.code || 'UNKNOWN',
        name: (e as Error)?.name
    })
    return result(
      { error: 'Service temporarily unavailable. Please try again.' },
      503,
    )
  }
  const now = Date.now()
  try {
    await db.query('BEGIN')
    await db.query('SELECT id FROM star_hub.hub WHERE id=1 FOR UPDATE')
    const old = req.cookies.get('star-session')?.value || ''
    const session = await queryOne(db, 'SELECT role FROM star_hub.sessions WHERE token=$1 AND "untilMs">$2', old, now)
    let role = (session?.role || 'guest') as Role
    let member =
      role === 'guest' && session
        ? (await queryOne(db, 'SELECT m.id,m.name,m.phone FROM star_hub.members m JOIN star_hub.member_links l ON l.member=m.id WHERE l.token=$1', old) as Member | undefined)
        : undefined
    let token: string | undefined
    if (f.action === 'join' || f.action === 'memberLogin') {
      if (role !== 'guest' || member)
        throw Error('Sign out before switching accounts.')
      const phone = memberPhone(f.phone)
      const joining = f.action === 'join'
      const pass = f.password
      if (
        typeof pass !== 'string' ||
        pass.length > 128 ||
        pass.trim().length < 8
      )
        throw Error('Choose a password of 8 to 128 characters.')
      const lock = 'member:' + phone
      const attempts = Number(
        (await queryOne(db, 'SELECT count FROM star_hub.attempts WHERE id=$1 AND "resetMs">$2', lock, now))?.count || 0,
      )
      if (attempts >= 8) throw Error('Try again in five minutes.')
      const row = await queryOne(db, 'SELECT id,name,phone,salt,hash FROM star_hub.members WHERE phone=$1', phone) as (Member & { salt: string; hash: string }) | undefined
      const salt = row?.salt || randomBytes(16).toString('hex')
      const derived = scryptSync(pass, salt, 32)
      if (
        (joining && row) ||
        (!joining &&
          (!row || !timingSafeEqual(Buffer.from(row.hash, 'hex'), derived)))
      ) {
        await execute(db, 'INSERT INTO star_hub.attempts VALUES ($1,$2,$3) ON CONFLICT (id) DO UPDATE SET count=EXCLUDED.count, "resetMs"=EXCLUDED."resetMs"', 
          lock,
          attempts + 1,
          now + 300000,
        )
        await db.query('COMMIT')
        return result(
          {
            error: joining
              ? 'Unable to register this number. Try signing in.'
              : 'Check your mobile number and password.',
          },
          401,
        )
      }
      if (joining) {
        const name = typeof f.name === 'string' ? f.name.trim() : ''
        if (name.length < 2 || name.length > 80)
          throw Error('Enter your full name.')
        const id = 'SP-' + randomBytes(6).toString('hex').toUpperCase()
        await execute(db, 'INSERT INTO star_hub.members VALUES($1,$2,$3,$4,$5)', 
          id,
          name,
          phone,
          salt,
          derived.toString('hex'),
        )
        member = { id, name, phone }
      } else if (row) {
        member = { id: row.id, name: row.name, phone }
      }
      if (!member) throw Error('Please sign in again.')
      await execute(db, 'DELETE FROM star_hub.sessions WHERE token=$1 OR "untilMs"<=$2', 
        old,
        now,
      )
      await execute(db, 'DELETE FROM star_hub.attempts WHERE id=$1', lock)
      token = randomBytes(32).toString('hex')
      await execute(db, 'INSERT INTO star_hub.sessions VALUES ($1,$2,$3)', 
        token,
        'guest',
        now + 8 * 3600000,
      )
      await execute(db, 'INSERT INTO star_hub.member_links VALUES ($1,$2)', token, member.id)
      f = { action: 'view' }
    }
    if (f.action === 'login' || f.action === 'logout') {
      role = 'guest'
      member = undefined
      token = ''
      if (f.action === 'login') {
        if (!roles.includes(f.role) || typeof f.password !== 'string' || f.password.length > 128)
          throw Error('Invalid sign-in.')
        const row = await queryOne(db, 'SELECT count FROM star_hub.attempts WHERE id=$1 AND "resetMs">$2', f.role, now)
        if (Number(row?.count || 0) >= 10)
          throw Error('Too many attempts. Try again in 5 minutes.')
        const { salt, hash } = JSON.parse(process.env.STAFF_CREDENTIALS_JSON || '{}')[f.role] || {}
        if (
          !salt || !hash || !timingSafeEqual(
            Buffer.from(hash, 'hex'),
            scryptSync(f.password, salt, 32),
          )
        ) {
          await execute(db, 'INSERT INTO star_hub.attempts VALUES ($1,$2,$3) ON CONFLICT (id) DO UPDATE SET count=EXCLUDED.count, "resetMs"=EXCLUDED."resetMs"', 
            f.role,
            Number(row?.count || 0) + 1,
            now + 300000,
          )
          await db.query('COMMIT')
          return result({ error: 'Check your role and password.' }, 401)
        }
        await execute(db, 'DELETE FROM star_hub.attempts WHERE id=$1', f.role)
        role = f.role
        token = randomBytes(32).toString('hex')
        await execute(db, 'INSERT INTO star_hub.sessions VALUES ($1,$2,$3)', 
          token,
          role,
          now + 8 * 3600000,
        )
      }
      await execute(db, 'DELETE FROM star_hub.sessions WHERE token=$1 OR "untilMs"<=$2', 
        old,
        now,
      )
      f = { action: 'view' }
    }
    const item = await queryOne(db, 'SELECT content FROM star_hub.hub WHERE id=1', )
    const data: Data = item ? JSON.parse(String(item.content)) : empty()
    let linked = member
    if (f.action === 'book' && f.memberCode) {
      if (!roles.some((r) => r === role) || typeof f.memberCode !== 'string')
        throw Error('Sign in as a member to earn points.')
      linked = await queryOne(db, 'SELECT id,name,phone FROM star_hub.members WHERE id=$1 AND phone=$2', f.memberCode.trim().toUpperCase(), memberPhone(f.phone)) as
        | Member
        | undefined
      if (!linked)
        throw Error('Check the member ID and registered mobile number.')
    }
    // Revocation shares the hub lock with updates from the phone settings route.
    const forgetPhone = token !== undefined && removePhone(data, req.cookies.get(deviceCookie)?.value, role)
    const bookingCount = data.bookings.length
    const slip = act(data, f, role, undefined, linked)
    const newBooking = f.action === 'book' && data.bookings.length > bookingCount ? data.bookings[0] : undefined
    if (forgetPhone || !['view', 'lookup'].includes(f.action))
      await execute(db, 'INSERT INTO star_hub.hub VALUES (1,$1) ON CONFLICT (id) DO UPDATE SET content=EXCLUDED.content', 
        JSON.stringify(data),
      )
    await db.query('COMMIT')
    if (newBooking && hasPushPhones(data)) {
      // An idempotent retry returns its previous slip without adding a booking.
      try { after(() => notifyBooking(newBooking)) }
      catch { console.error('STAFF_PUSH_SCHEDULE_FAILED') }
    }
    const response = result({ view: project(data, role, member), slip })
    if (forgetPhone || token === '') response.cookies.delete(deviceCookie)
    if (token !== undefined)
      response.cookies.set('star-session', token, {
        httpOnly: true,
        sameSite: 'strict',
        secure: process.env.NODE_ENV === 'production' || req.nextUrl.protocol === 'https:',
        maxAge: token ? 28800 : 0,
        path: '/',
      })
    return response
  } catch (e) {
    await db.query('ROLLBACK').catch(() => {})
    return result(
      {
        error:
          e instanceof Error && !('code' in e)
            ? e.message
            : 'Could not save changes. Please try again.',
      },
      400,
    )
  } finally {
    db.release()
  }
}
