import { NextRequest, NextResponse } from 'next/server'
import {
  deviceCookie,
  manage,
  PushIssue,
  testPhone,
} from '../../../lib/staffPush'
export const runtime = 'nodejs'

function reply(body: unknown, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { 'Cache-Control': 'private, no-store' },
  })
}
export async function POST(req: NextRequest) {
  const origin = req.headers.get('origin')
  if (
    req.headers.get('x-hub') !== '1' ||
    !origin ||
    !URL.canParse(origin) ||
    new URL(origin).host !== req.headers.get('host') ||
    (process.env.NODE_ENV === 'production' &&
      new URL(origin).protocol !== 'https:') ||
    !req.headers.get('content-type')?.startsWith('application/json')
  )
    return reply({ error: 'Invalid request.' }, 403)
  const token = req.cookies.get('star-session')?.value
  if (!token) return reply({ error: 'Staff sign-in required.' }, 401)
  let form
  try {
    const raw = await req.text()
    if (raw.length > 5000) return reply({ error: 'Invalid size.' }, 413)
    form = JSON.parse(raw)
    if (!form || typeof form !== 'object' || Array.isArray(form)) throw Error()
  } catch {
    return reply({ error: 'Invalid request.' }, 400)
  }
  try {
    const answer = await manage(
      token,
      req.cookies.get(deviceCookie)?.value || '',
      form,
    )
    if (answer.test) await testPhone(answer.test)
    const response = reply(answer.reply)
    if (answer.cookie !== undefined)
      response.cookies.set(deviceCookie, answer.cookie, {
        httpOnly: true,
        sameSite: 'strict',
        secure:
          process.env.NODE_ENV === 'production' ||
          req.nextUrl.protocol === 'https:',
        path: '/',
        maxAge: answer.cookie ? 31536000 : 0,
      })
    return response
  } catch (e) {
    if (e instanceof PushIssue) return reply({ error: e.message }, e.status)
    console.error('STAFF_PUSH_SETTINGS_FAILED')
    return reply({ error: 'Mobile alerts are temporarily unavailable.' }, 503)
  }
}
