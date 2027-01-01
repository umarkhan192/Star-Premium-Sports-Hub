import test from 'node:test'
import assert from 'node:assert/strict'
import {
  act,
  uid,
  price,
  hours,
  empty,
  groundDay,
  midnight,
  trend,
  findOpening,
  summary,
} from '../lib/model.ts'
const d = midnight('2027-01-01')
function book(data, start, duration, a = 0, actor = 'guest') {
  const rates = hours(start, duration).map((t) => price(a, t, data.settings))
  return act(
    data,
    {
      action: 'book',
      start,
      duration,
      a,
      key: uid(),
      qty: 1,
      name: 'Test entry',
      method: 'Cash in hand',
      phone: '03000000000',
      total: rates.reduce((a, b) => a + b, 0),
    },
    actor,
    start - 1,
  )
}
test('Next free fits the entire duration and starts on the requested date', () => {
  const c = empty().settings
  const busy = new Set([d + 15, d + 16, d + 18, d + 24])
  assert.equal(findOpening(busy, 0, d + 13.5, 2, d + 48, c), d + 19)
  assert.equal(findOpening(busy, 0, d + 24, 1, d + 48, c), d + 25)
  assert.equal(findOpening(busy, 0, d + 23, 2, d + 25, c), null)
  assert.equal(findOpening(busy, 1, d + 15, 3, d + 25, c), d + 15)
})
test('Rate filters use the current cutoffs and midnight counts as night', () => {
  const c = { ...empty().settings, dayAt: 8, nightAt: 20 }
  const next = (t, p) => findOpening(new Set(), 0, d + t, 1, d + 48, c, p)
  assert.equal(next(7.5, 'Day'), d + 8)
  assert.equal(next(19.5, 'Night'), d + 20)
  assert.equal(next(24, 'Night'), d + 24)
  assert.equal(next(20, 'Day'), d + 32)
})
test('Ground calendar splits midnight, shows events, and ignores kids and cancellations', () => {
  const s = empty()
  const b = book(s, d - 1, 3)
  book(s, d + 2, 5, 1)
  act(
    s,
    {
      action: 'publish',
      block: true,
      kind: 'Tournament',
      title: 'Match',
      detail: '',
      start: d + 3,
      duration: 3,
    },
    'owner',
    d - 4,
  )
  assert.equal(groundDay(s, d - 24).reserved, 1)
  const day = groundDay(s, d)
  assert.equal(day.timeline.length, 24)
  assert.equal(day.reserved, 2)
  assert.equal(day.events, 3)
  assert.equal(day.timeline[0].booking.id, b.id)
  assert.equal(day.timeline[3].event.title, 'Match')
  act(s, { action: 'cancel', id: b.id }, 'admin', d - 1)
  assert.equal(groundDay(s, d).reserved, 0)
})
test('Fourteen-day chart reconciles collections, refunds, and sales across the year boundary', () => {
  const s = empty()
  const b = book(s, d + 2, 1, 0, 'admin')
  const pay = (at, refund = false) =>
    act(
      s,
      {
        action: 'payment',
        id: b.id,
        tx: uid(),
        method: 'Cash in hand',
        amount: 500,
        reference: 'Test note',
        refund,
      },
      'owner',
      at,
    )
  pay(d - 0.1)
  pay(d, true)
  pay(d + 25)
  act(s, { action: 'complete', id: b.id }, 'admin', d + 26)
  const data = trend(s, d + 24, 14)
  assert.equal(data.length, 14)
  assert.equal(data.at(-2).net, -500)
  assert.equal(data.at(-2).sales, 1600)
  assert.equal(data.at(-1).sales, 0)
  for (const r of data) {
    const stats = summary(s, r.day, r.day + 24)
    assert.equal(r.sales, stats.sales)
    assert.equal(r.net, stats.net)
  }
})
test('Unused dashboard shows no synthetic revenue and no blocked hours', () => {
  const s = empty()
  assert.equal(
    trend(s, d, 7).every((x) => !x.sales && !x.net),
    true,
  )
  assert.equal(
    groundDay(s, d).timeline.every((x) => !x.booking && !x.event),
    true,
  )
})

import { rotate } from '../scripts/rotate-staff.mjs'
import { mkdtempSync, rmSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { scryptSync } from 'node:crypto'
import { DatabaseSync } from 'node:sqlite'
test('Staff reset supports cancellation, changes only hashes and sessions, and retains booking records', () => {
  const dir = mkdtempSync(join(tmpdir(), 'star2-'))
  const file = join(dir, 'staff.json'),
    db = new DatabaseSync(join(dir, 'hub.db'))
  try {
    db.exec(
      "CREATE TABLE sessions (token TEXT);INSERT INTO sessions VALUES ('test');CREATE TABLE hub(id INTEGER PRIMARY KEY, content TEXT);INSERT INTO hub VALUES(1, 'fixture')",
    )
    const previous = JSON.stringify({
      owner: { hash: 'old' },
      admin: { hash: 'old' },
      cashier: { hash: 'old' },
    })
    writeFileSync(file, previous)
    assert.equal(
      rotate(dir, () => false),
      false,
    )
    assert.equal(readFileSync(file, 'utf8'), previous)
    assert.equal(db.prepare('SELECT * FROM sessions').all().length, 1)
    let saved
    assert.ok(
      rotate(dir, (lines) => {
        saved = lines
        return true
      }),
    )
    const after = JSON.parse(readFileSync(file, 'utf8'))
    for (const line of saved.split('\r\n')) {
      const [role, pass] = line.split(/ +/)
      assert.ok(
        scryptSync(pass, after[role].salt, 32).toString('hex') ===
          after[role].hash,
      )
    }
    assert.equal(db.prepare('SELECT * FROM sessions').all().length, 0)
    assert.equal(db.prepare('SELECT content FROM hub').get().content, 'fixture')
  } finally {
    db.close()
    rmSync(dir, { recursive: true, force: true })
  }
})
