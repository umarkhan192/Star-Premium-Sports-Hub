import test from 'node:test'
import assert from 'node:assert/strict'
import {
  act,
  empty,
  project,
  occupied,
  paid,
  summary,
  midnight,
  range,
} from '../lib/model.ts'
const d = midnight('2027-01-01'),
  now = d + 11.2
const form = (values = {}) => ({
  action: 'book',
  key: crypto.randomUUID().replaceAll('-', ''),
  start: d + 17,
  duration: 2,
  a: 0,
  qty: 1,
  method: 'JazzCash',
  total: 2600,
  name: 'Test team',
  phone: '03000000000',
  ...values,
})
const event = {
  action: 'publish',
  kind: 'Tournament',
  start: d + 18,
  duration: 3,
  title: 'Practice',
  detail: '',
  block: true,
}
test('Two hours across the rate change, one booking per request', () => {
  const s = empty(),
    f = form(),
    b = act(s, f, 'guest', now)
  assert.deepEqual(b.rates, [1000, 1600])
  assert.equal(b.status, 'Pending')
  assert.equal(act(s, f, 'guest', now).id, b.id)
  assert.equal(s.bookings.length, 1)
})
test('Adjacent hours allowed, overlapping requests and tournaments blocked', () => {
  const s = empty()
  act(s, form(), 'guest', now)
  assert.throws(() => act(s, form({ start: d + 18 }), 'cashier', now), /taken/)
  assert.throws(() => act(s, event, 'owner', now), /already/)
  act(s, form({ start: d + 19, total: 3200 }), 'admin', now)
  assert.equal(s.bookings.length, 2)
})
test('Events reserve cricket only. Kids have no simultaneous capacity cap', () => {
  const s = empty()
  act(s, event, 'admin', now)
  assert.throws(() => act(s, form(), 'guest', now))
  for (const a of [1, 2, 1])
    act(s, form({ a, qty: 25, total: 7500 }), 'guest', now)
  assert.equal(s.bookings.length, 3)
  act(s, { action: 'unpublish', id: s.games[0].id }, 'admin', now)
  assert.deepEqual(occupied(s), [])
})
test('No private booking or expense details in guest calendar', () => {
  const s = empty()
  const b = act(s, form(), 'guest', now)
  assert.equal(project(s, 'guest').bookings.length, 0)
  assert.equal(project(s, 'admin').bookings[0].key, '')
  assert.throws(() =>
    act(s, { action: 'lookup', key: 'a'.repeat(32) }, 'guest'),
  )
  assert.equal(act(s, { action: 'lookup', key: b.key }, 'guest').id, b.id)
})
test('Guest and cashier role checks', () => {
  for (const r of ['guest', 'cashier'])
    for (const f of [event, { action: 'config' }, { action: 'expense' }])
      assert.throws(() => act(empty(), f, r, now))
})
test('Price tampering, invalid phone and past times rejected', () => {
  for (const x of [
    { total: 1 },
    { phone: '555' },
    { start: d },
    { a: 4 },
    { duration: 0 },
    { duration: 2.5 },
  ])
    assert.throws(() => act(empty(), form(x), 'guest', now))
})
test('Consecutive hours can cross midnight', () => {
  const s = empty(),
    b = act(s, form({ start: d + 23, total: 3200 }), 'guest', now)
  assert.deepEqual(occupied(s), [d + 23, d + 24])
  assert.match(range(b.start, 2), /\+1 day/)
})
test('Rate change preserves the original amount', () => {
  const s = empty()
  act(s, form(), 'cashier', now)
  act(s, { action: 'config', ...s.settings, night: 2000 }, 'owner', now)
  assert.equal(s.bookings[0].total, 2600)
})
test('Booking approval, partial payment, safe repeat, balance, sales and expenses', () => {
  const s = empty(),
    b = act(s, form(), 'guest', now)
  const p = {
    action: 'payment',
    tx: '1'.repeat(32),
    id: b.id,
    method: 'JazzCash',
    amount: 1000,
    reference: 'demo-01',
  }
  assert.throws(() => act(s, p, 'cashier', now))
  act(s, { action: 'confirm', id: b.id }, 'admin', now)
  act(s, p, 'cashier', now)
  act(s, p, 'cashier', now)
  assert.equal(paid(b), 1000)
  assert.throws(() => act(s, { ...p, tx: '2'.repeat(32) }, 'cashier', now))
  assert.equal(summary(s, d, d + 24).sales, 0)
  act(
    s,
    {
      ...p,
      tx: '3'.repeat(32),
      amount: 1600,
      method: 'Cash in hand',
      reference: '',
    },
    'cashier',
    now,
  )
  act(s, { action: 'complete', id: b.id }, 'cashier', d + 19)
  act(
    s,
    { action: 'expense', amount: 300, method: 'Cash in hand', title: 'Lights' },
    'owner',
    d + 19,
  )
  const t = summary(s, d, d + 24)
  assert.deepEqual([t.net, t.sales, t.due, t.costs], [2600, 2600, 0, 300])
})
test('Only owner can record refund and manager can release slot', () => {
  const s = empty(),
    b = act(s, form(), 'cashier', now)
  const p = {
    action: 'payment',
    tx: '1'.repeat(32),
    id: b.id,
    method: 'JazzCash',
    amount: 1000,
    reference: 'demo-01',
  }
  act(s, p, 'cashier', now)
  const cancel = { action: 'cancel', id: b.id }
  assert.throws(() => act(s, cancel, 'admin', now))
  const f = { ...p, refund: true, tx: 'f'.repeat(32) }
  assert.throws(() => act(s, f, 'cashier', now))
  act(s, f, 'owner', now)
  act(s, cancel, 'admin', now)
  assert.equal(summary(s, d, d + 24).net, 0)
  assert.deepEqual(occupied(s), [])
})
test('Drawer count ignores wallet revenue and explains a shortage', () => {
  const s = empty(),
    b = act(s, form(), 'cashier', now)
  for (const [i, method, amount] of [
    [1, 'Cash in hand', 1600],
    [2, 'JazzCash', 1000],
  ])
    act(
      s,
      {
        action: 'payment',
        tx: String(i).repeat(32),
        amount,
        reference: 'test',
        method,
        id: b.id,
      },
      'cashier',
      now,
    )
  act(
    s,
    {
      action: 'expense',
      amount: 300,
      title: 'Supplies',
      method: 'Cash in hand',
    },
    'admin',
    now,
  )
  const f = { action: 'count', opening: 500, counted: 1750, note: '' }
  assert.throws(() => act(s, f, 'admin', now))
  act(s, { ...f, note: 'Recount needed' }, 'admin', now)
  assert.equal(s.counts[0].expected, 1800)
  assert.equal(s.counts[0].counted - s.counts[0].expected, -50)
  assert.equal(project(s, 'guest').counts.length, 0)
})
