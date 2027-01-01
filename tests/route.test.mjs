import { test } from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { NextRequest } from 'next/server.js'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { timeNow, price, defaults, uid } from '../lib/model.ts'

test('Local SQLite route shares calendar, persists receipts, protects owner tools and logs out', async () => {
  const cwd = process.cwd()
  const temp = mkdtempSync(resolve(cwd, '.qa-'))
  try {
    const output = resolve(temp, 'hub.cjs')
    await build({
      entryPoints: ['app/api/hub/route.ts'],
      bundle: true,
      outfile: output,
      platform: 'node',
      format: 'cjs',
      packages: 'external',
    })
    const {
      default: { POST },
    } = await import(pathToFileURL(output))
    process.chdir(temp)
    const credentials = execFileSync(
      process.execPath,
      [resolve(cwd, 'scripts/setup.mjs')],
      { encoding: 'utf8' },
    )
    const password = credentials
      .split(/\r?\n/)
      .find((line) => line.startsWith('owner '))
      .split(' ')[1]
    async function call(data, cookie = '') {
      const req = new NextRequest('http://localhost/api/hub', {
        method: 'POST',
        headers: {
          origin: 'http://localhost',
          host: 'localhost',
          'x-hub': '1',
          cookie,
        },
        body: JSON.stringify(data),
      })
      const response = await POST(req)
      return {
        status: response.status,
        body: await response.json(),
        cookie: response.headers.get('set-cookie')?.split(';')[0],
      }
    }
    const start = Math.floor(timeNow()) + 30
    const form = {
      action: 'book',
      key: uid(),
      name: 'Test Crew',
      phone: '03000000000',
      a: 0,
      qty: 1,
      start,
      duration: 1,
      method: 'Card',
      total: price(0, start, defaults),
    }
    const replies = await Promise.all([
      call(form),
      call({ ...form, key: uid() }),
    ])
    assert.deepEqual(replies.map((x) => x.status).sort(), [200, 400])
    const ref = replies.find((x) => x.status === 200).body.slip
    const guest = await call({ action: 'view' })
    assert.deepEqual(guest.body.view.taken, [start])
    assert.deepEqual(guest.body.view.bookings, [])
    assert.equal(
      (await call({ action: 'login', role: 'owner', password: 'wrong' }))
        .status,
      401,
    )
    const session = await call({ action: 'login', role: 'owner', password })
    assert.equal(session.body.view.role, 'owner')
    const token = session.cookie
    const approve = { action: 'confirm', id: ref.id }
    assert.equal((await call(approve)).status, 400)
    assert.equal((await call(approve, token)).body.slip.status, 'Confirmed')
    assert.equal(
      (await call({ action: 'lookup', key: ref.key })).body.slip.status,
      'Confirmed',
    )
    const event = {
      action: 'publish',
      kind: 'Tournament',
      start: start + 5,
      duration: 3,
      block: true,
      title: 'Practice',
      detail: '',
    }
    assert.equal((await call(event, token)).status, 200)
    const calendar = await call({ action: 'view' })
    assert.equal(calendar.body.view.games[0].title, 'Practice')
    assert.equal(calendar.body.view.taken.length, 4)
    await call({ action: 'logout' }, token)
    assert.equal(
      (await call({ action: 'view' }, token)).body.view.role,
      'guest',
    )
  } finally {
    process.chdir(cwd)
    rmSync(temp, { recursive: true, force: true })
  }
})
