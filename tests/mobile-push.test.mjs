import { test } from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { createRequire } from 'node:module'
import { createECDH, randomBytes } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { NextRequest } from 'next/server.js'
import { generateRequestDetails, generateVAPIDKeys } from 'web-push'
import { price, timeNow, empty, roles, uid } from '../lib/model.ts'

test('Worker displays a background alert, opens a fixed local route and never caches requests', async () => {
  const events = {},
    displays = [],
    opened = []
  const self = {
    addEventListener: (event, handler) => {
      events[event] = handler
    },
    location: { origin: 'https://example.test' },
    registration: {
      async showNotification(title, options) {
        displays.push({ title, ...options })
      },
    },
    clients: {
      async openWindow(url) {
        opened.push(url)
      },
    },
  }
  runInNewContext(readFileSync('public/staff-push.js', 'utf8'), { self, URL })
  assert.equal(events.fetch, undefined)
  let pending
  const waitUntil = (p) => {
    pending = p
  }
  events.push({
    waitUntil,
    data: {
      json: () => ({
        event: 'booking',
        title: 'New request',
        body: 'Indoor cricket',
        tag: 'id-test',
      }),
    },
  })
  await pending
  assert.equal(displays[0].tag, 'star-id-test')
  events.push({
    waitUntil,
    data: {
      json: () => {
        throw Error()
      },
    },
  })
  await pending
  assert.equal(displays[1].title, 'Star Premium Sports Hub')
  events.notificationclick({
    waitUntil,
    notification: { close() {}, data: { url: 'https://example.invalid/' } },
  })
  await pending
  assert.deepEqual(opened, ['https://example.test/?staff=bookings'])
})

test('Only staff subscribe. One committed booking fans out once, without customer details. Logout and revocation work.', async (t) => {
  // An isolated adapter replaces pg before either route loads. No external connection or push is attempted.
  const env = {
    STAR_WEB_PUSH: JSON.stringify({
      ...generateVAPIDKeys(),
      sealKey: randomBytes(32).toString('base64url'),
    }),
    STAFF_CREDENTIALS_JSON: JSON.stringify(
      Object.fromEntries(
        roles.map((role) => [role, { hash: randomBytes(32).toString('hex') }]),
      ),
    ),
    DATABASE_CA: 'isolated',
    DATABASE_URL: 'isolated',
    NODE_ENV: 'test',
  }
  const tokens = Object.fromEntries(roles.map((role) => [role, role]))
  tokens.member = 'guest'
  const out = [],
    jobs = []
  let saved = JSON.stringify(empty()),
    tx,
    expire = '',
    failCommit = false
  let sqlQuery = async (sql, params = []) => {
    const [a] = params
    if (sql === 'BEGIN') tx = saved
    else if (sql === 'COMMIT') {
      if (failCommit) throw Error('test failure')
      saved = tx
      tx = undefined
    } else if (sql === 'ROLLBACK') tx = undefined
    else if (sql.startsWith('SELECT id FROM star_hub.hub'))
      return { rows: [{ id: 1 }] }
    else if (sql.startsWith('SELECT content FROM star_hub.hub'))
      return { rows: [{ content: tx ?? saved }] }
    else if (sql.startsWith('SELECT role FROM star_hub.sessions'))
      return { rows: tokens[a] ? [{ role: tokens[a] }] : [] }
    else if (sql.startsWith('DELETE FROM star_hub.sessions')) delete tokens[a]
    else if (
      sql.startsWith('UPDATE star_hub.hub') ||
      sql.startsWith('INSERT INTO star_hub.hub')
    )
      tx = a
    else throw Error('Unexpected SQL in isolated test')
    return { rows: [], rowCount: 1 }
  }
  class Pool {
    on() {}
    connect() {
      return { query: sqlQuery, release() {} }
    }
    query(sql, args) {
      return sqlQuery(sql, args)
    }
  }
  const require = createRequire(import.meta.url)
  const fakeRequire = (id) => {
    if (id === 'pg') return { Pool }
    if (id === 'server-only') return {}
    if (id === 'next/server')
      return { ...require('next/server.js'), after: (fn) => jobs.push(fn) }
    if (id === 'web-push')
      return {
        sendNotification: async (sub, body, options) => {
          const req = generateRequestDetails(sub, body, options)
          out.push({
            endpoint: sub.endpoint,
            payload: JSON.parse(body),
            encrypted: Buffer.isBuffer(req.body) && !req.body.includes(body),
            auth: !!req.headers.Authorization,
          })
          if (expire === sub.endpoint)
            throw Object.assign(new Error(), { statusCode: 410 })
        },
      }
    if (id.startsWith('node:')) return require(id)
    throw Error('Unexpected dependency ' + id)
  }
  async function route(name) {
    const result = await build({
      entryPoints: ['app/api/' + name + '/route.ts'],
      write: false,
      bundle: true,
      platform: 'node',
      format: 'cjs',
      packages: 'external',
    })
    const m = { exports: {} }
    new Function(
      'require',
      'module',
      'exports',
      'process',
      result.outputFiles[0].text,
    )(fakeRequire, m, m.exports, { env })
    return m.exports.POST
  }
  const hub = await route('hub'),
    push = await route('push')
  const origin = 'https://example.test'
  async function call(handler, body, role = '', cookie = '', from = origin) {
    const res = await handler(
      new NextRequest(origin + '/api/' + (handler === hub ? 'hub' : 'push'), {
        method: 'POST',
        headers: {
          origin: from,
          host: 'example.test',
          'content-type': 'application/json',
          'x-hub': '1',
          cookie: [role ? 'star-session=' + role : '', cookie]
            .filter(Boolean)
            .join('; '),
        },
        body: JSON.stringify(body),
      }),
    )
    return {
      status: res.status,
      body: await res.json(),
      cookie: res.headers.get('set-cookie') || '',
    }
  }
  const urls = [
    'https://fcm.googleapis.com/fcm/send/phone_A:123',
    'https://web.push.apple.com/phone_B-456',
    'https://updates.push.services.mozilla.com/wpush/v2/phone_C-123',
  ]
  const subs = Object.fromEntries(
    roles.map((role, i) => [
      role,
      {
        endpoint: urls[i],
        keys: {
          auth: randomBytes(16).toString('base64url'),
          p256dh: createECDH('prime256v1').generateKeys().toString('base64url'),
        },
      },
    ]),
  )
  const cookies = {}
  const manage = (role, op, extra = {}) =>
    call(
      push,
      { expectedRole: role, op, endpoint: subs[role]?.endpoint, ...extra },
      role,
      cookies[role],
    )
  for (const role of ['', 'member', 'expired'])
    assert.equal(
      (await manage(role, 'enable', { subscription: subs.owner })).status,
      401,
    )
  assert.equal(
    (await call(push, {}, 'admin', '', 'https://elsewhere.test')).status,
    403,
  )
  assert.equal(
    (await manage('admin', 'enable', { expectedRole: 'owner' })).status,
    409,
  )
  assert.equal(
    (await manage('cashier', 'reset', { target: 'owner' })).status,
    403,
  )
  assert.equal(
    (
      await manage('admin', 'enable', {
        subscription: { ...subs.admin, endpoint: 'https://unknown.invalid/no' },
      })
    ).status,
    400,
  )
  for (const role of roles) {
    const res = await manage(role, 'enable', { subscription: subs[role] })
    assert.equal(res.status, 200)
    assert.equal(res.body.enabled, true)
    assert.match(res.cookie, /HttpOnly/i)
    assert.match(res.cookie, /Secure/i)
    cookies[role] = res.cookie.split(';')[0]
    assert.equal((await manage(role, 'status')).body.enabled, true)
    assert.doesNotMatch(
      (await sqlQuery('SELECT content FROM star_hub.hub WHERE id=1')).rows[0]
        .content,
      /push.apple.com|fcm.googleapis.com|p256dh|mozilla.com/,
    )
    assert.equal(JSON.stringify(res.body).includes(subs[role].endpoint), false)
    if (role !== 'owner') assert.equal(res.body.summaries, undefined)
  }
  assert.deepEqual(
    (await manage('owner', 'status')).body.summaries.map((x) => x.count),
    [1, 1, 1],
  )
  for (const role of roles) {
    const view = await call(hub, { action: 'view' }, role)
    assert.equal(view.status, 200)
    assert.doesNotMatch(
      JSON.stringify(view.body),
      /_starPushV1|endpoint|sealKey|privateKey/,
    )
  }
  assert.equal((await manage('owner', 'test')).status, 200)
  assert.equal((await manage('owner', 'test')).status, 429)
  assert.equal(out.length, 1)
  assert.equal(out[0].payload.event, 'test')
  out.length = 0
  const start = Math.ceil(timeNow()) + 6
  const form = {
    action: 'book',
    name: 'Fictional Crew',
    phone: '03000000001',
    key: uid(),
    a: 0,
    qty: 1,
    start,
    duration: 1,
    total: price(0, start, empty().settings),
    method: 'Card',
  }
  failCommit = true
  assert.equal((await call(hub, form)).status, 400)
  failCommit = false
  assert.equal(jobs.length, 0)
  const created = await call(hub, form)
  assert.equal(created.status, 200)
  assert.equal(out.length, 0)
  assert.equal(jobs.length, 1)
  await jobs.shift()()
  assert.deepEqual(out.map((o) => o.endpoint).sort(), [...urls].sort())
  assert.equal(new Set(out.map((o) => o.payload.tag)).size, 1)
  for (const entry of out) {
    assert.ok(entry.auth && entry.encrypted)
    assert.equal(entry.payload.event, 'booking')
    assert.match(entry.payload.body, /Indoor cricket.*PKT/)
    for (const sensitive of [
      form.name,
      form.key,
      form.phone,
      created.body.slip.id,
    ])
      assert.equal(JSON.stringify(entry.payload).includes(sensitive), false)
  }
  assert.equal((await call(hub, form)).status, 200)
  assert.equal((await call(hub, { ...form, key: uid() })).status, 400)
  assert.equal(jobs.length, 0)
  assert.equal(
    (await call(hub, { action: 'logout' }, 'cashier', cookies.cashier)).status,
    200,
  )
  assert.equal(
    (await manage('owner', 'status')).body.summaries.find(
      (x) => x.role === 'cashier',
    ).count,
    0,
  )
  expire = urls[1]
  const next = start + 2
  assert.equal(
    (
      await call(
        hub,
        {
          ...form,
          key: uid(),
          start: next,
          total: price(0, next, empty().settings),
        },
        'owner',
      )
    ).status,
    200,
  )
  await jobs.shift()()
  assert.equal(out.length, 5)
  assert.equal((await manage('admin', 'status')).body.enabled, false)
  assert.equal((await manage('owner', 'disable')).body.count, 0)
  assert.equal(
    (await manage('admin', 'enable', { subscription: subs.admin })).status,
    200,
  )
  assert.equal(
    (await manage('owner', 'reset', { target: 'admin' })).body.summaries.find(
      (x) => x.role === 'admin',
    ).count,
    0,
  )
  assert.equal((await call(hub, { action: 'view' })).body.view.taken.length, 2)
})
