import { DatabaseSync } from 'node:sqlite'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { NextRequest } from 'next/server.js'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { timeNow, price, defaults, uid } from '../lib/model.ts'

test('Member SQLite integration, account isolation, staff linkage and transactional redemption', async () => {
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
    const profile = {
      action: 'join',
      name: 'Test member',
      phone: '03001234567',
      password: uid(),
    }
    const login = { ...profile, action: 'memberLogin' }
    assert.equal((await call({ ...profile, password: 'short' })).status, 400)
    const created = await call({ ...profile, points: 999, role: 'owner' })
    assert.equal(created.status, 200)
    assert.equal(created.body.view.role, 'guest')
    const account = created.body.view.member
    assert.match(account.id, /^SP-[0-9A-F]{12}$/)
    assert.equal(account.points, 0)
    assert.equal(account.hash, undefined)
    assert.equal(account.salt, undefined)
    assert.ok(created.cookie)
    assert.equal(
      (await call({ ...profile, phone: '+92 300 1234567' })).status,
      401,
    )
    assert.equal((await call({ ...login, password: uid() })).status, 401)
    const check = async (cookie) =>
      (await call({ action: 'view' }, cookie)).body.view
    const form = (h) => ({
      action: 'book',
      key: uid(),
      name: 'Walk in',
      phone: profile.phone,
      a: 0,
      qty: 1,
      start: h,
      duration: 1,
      total: price(0, h, defaults),
      method: 'Cash in hand',
    })
    const guest = await call(form(start))
    assert.equal(guest.body.slip.memberId, undefined)
    assert.equal((await check(created.cookie)).member.visits.length, 0)
    const request = {
      ...form(start + 1),
      expectedMember: account.id,
      phone: '03000000001',
    }
    for (const forged of [
      { points: 100 },
      { discount: 100 },
      { memberId: account.id },
      { reward: { by: 'admin' } },
      { memberCode: account.id },
    ]) {
      assert.equal(
        (await call({ ...request, ...forged }, created.cookie)).status,
        400,
      )
    }
    assert.equal((await call(request)).status, 400)
    const mine = await call(request, created.cookie)
    assert.equal(mine.status, 200)
    const booking = mine.body.slip
    assert.equal(booking.phone, profile.phone)
    assert.equal(booking.name, profile.name)
    assert.equal(booking.memberId, account.id)
    assert.equal(booking.key, '')
    assert.equal(
      (await call(request, created.cookie)).body.view.member.visits.length,
      1,
    )
    assert.equal(
      (await call({ action: 'lookup', key: request.key })).status,
      400,
    )
    const second = await call({ ...profile, phone: '03001234568' })
    assert.equal(second.body.view.member.visits.length, 0)
    assert.equal(
      (await call({ action: 'lookup', key: request.key }, second.cookie))
        .status,
      400,
    )
    await call({ action: 'logout' }, created.cookie)
    assert.equal((await check(created.cookie)).member, undefined)
    const signed = await call({ ...login, phone: '+923001234567' })
    assert.equal(signed.body.view.member.id, account.id)
    assert.notEqual(signed.cookie, created.cookie)
    const owner = await call({ action: 'login', role: 'owner', password })
    assert.equal(owner.body.view.role, 'owner')
    const counter = { ...form(start + 3), memberCode: account.id }
    assert.equal(
      (await call({ ...counter, phone: '03001234568' }, owner.cookie)).status,
      400,
    )
    const other = await call(counter, owner.cookie)
    assert.equal(other.body.slip.memberId, account.id)
    assert.equal((await check(signed.cookie)).member.visits.length, 2)
    const id = booking.id
    assert.equal(
      (await call({ action: 'confirm', id }, owner.cookie)).status,
      200,
    )
    const apply = { action: 'redeem', id }
    assert.equal((await call(apply, owner.cookie)).status, 400)
    // Only the isolated temporary database is used for past matches.
    const db = new DatabaseSync('data/hub.db')
    try {
      const stored = db
        .prepare('SELECT hash,salt FROM members WHERE id=?')
        .get(account.id)
      assert.notEqual(stored.hash, profile.password)
      assert.ok(stored.salt)
      const state = JSON.parse(
        db.prepare('SELECT content FROM hub WHERE id=1').get().content,
      )
      for (let i = 0; i < 10; i++) {
        const hour = start - 24 * (i + 2)
        state.bookings.push({
          ...booking,
          id: 'SH-TEST' + i,
          key: uid(),
          status: 'Completed',
          start: hour,
          earnedAt: hour,
          at: hour - 1,
        })
      }
      db.prepare('UPDATE hub SET content=? WHERE id=1').run(
        JSON.stringify(state),
      )
    } finally {
      db.close()
    }
    assert.equal((await check(signed.cookie)).member.points, 100)
    assert.equal(
      (await call({ ...apply, role: 'cashier' }, signed.cookie)).status,
      400,
    )
    assert.equal((await call(apply)).status, 400)
    const results = await Promise.all([
      call(apply, owner.cookie),
      call(apply, owner.cookie),
    ])
    assert.deepEqual(results.map((r) => r.status).sort(), [200, 400])
    assert.equal(
      (await call({ ...apply, id: other.body.slip.id }, owner.cookie)).status,
      400,
    )
    const after = (await check(signed.cookie)).member
    assert.equal(after.points, 0)
    assert.equal(
      after.visits.find((b) => b.id === id).total,
      booking.total - 100,
    )
    assert.equal((await check(second.cookie)).member.points, 0)
    assert.equal(
      (await call({ action: 'cancel', id }, owner.cookie)).status,
      200,
    )
    assert.equal((await check(signed.cookie)).member.points, 100)
    assert.equal((await check()).member, undefined)
  } finally {
    process.chdir(cwd)
    rmSync(temp, { recursive: true, force: true })
  }
})
