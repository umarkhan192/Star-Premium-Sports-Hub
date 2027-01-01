import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  act,
  empty,
  midnight,
  price,
  hours,
  pointsFor,
  project,
  memberPhone,
  uid,
  summary,
  discount,
  trend,
} from '../lib/model.ts'

const member = {
  id: 'SP-000000000007',
  name: 'Test Eleven',
  phone: '03000000000',
}
const first = midnight('2027-01-01') + 9
function create(
  s,
  start,
  person = member,
  a = 0,
  duration = 1,
  role = 'cashier',
) {
  const total = hours(start, duration).reduce(
    (n, t) => n + price(a, t, s.settings),
    0,
  )
  const form = {
    action: 'book',
    start,
    a,
    key: uid(),
    qty: 1,
    total,
    duration,
    name: 'Visitor',
    phone: member.phone,
    method: 'Cash in hand',
  }
  return act(s, form, role, start - 1, person || undefined)
}
function change(s, b, action, role = 'cashier', extra = {}) {
  return act(s, { action, id: b.id, ...extra }, role, b.start)
}
function sample(n = 10) {
  const s = empty()
  for (let i = 0; i < n; i++) {
    const b = create(s, first + 24 * i)
    change(s, b, 'complete')
  }
  const b = create(s, first + 24 * n)
  return { s, b }
}
const points = (s) => pointsFor(s.bookings, member.id)
const payment = (amount, refund = false) => ({
  tx: uid(),
  amount,
  method: 'Cash in hand',
  reference: 'Counter',
  refund,
})
test('One completed multi-hour match earns 10 once, including a match spanning midnight', () => {
  const s = empty()
  const b = create(s, first + 14, member, 0, 3, 'guest')
  assert.equal(b.status, 'Pending')
  assert.equal(points(s), 0)
  change(s, b, 'confirm', 'admin')
  assert.equal(points(s), 0)
  assert.throws(() =>
    act(s, { action: 'complete', id: b.id }, 'cashier', b.start - 1),
  )
  change(s, b, 'complete')
  assert.equal(points(s), 10)
  assert.throws(() => change(s, b, 'complete'))
  assert.equal(points(s), 10)
})
test('Kids, guest cricket and cancellation do not earn points', () => {
  const s = empty()
  for (const a of [1, 2]) {
    const b = create(s, first, member, a)
    change(s, b, 'complete')
  }
  const walkIn = create(s, first, null)
  change(s, walkIn, 'complete')
  const cancelled = create(s, first + 1)
  change(s, cancelled, 'cancel', 'admin')
  assert.equal(points(s), 0)
  assert.equal(project(s, 'guest', member).member.visits.length, 3)
  assert.equal(project(s, 'guest').member, undefined)
})
test('All staff roles can apply one reward. Members cannot grant themselves a discount', () => {
  for (const role of ['owner', 'admin', 'cashier']) {
    const { s, b } = sample(20)
    assert.throws(() =>
      act(
        s,
        { action: 'redeem', id: b.id, role: 'owner' },
        'guest',
        b.start,
        member,
      ),
    )
    assert.throws(() => change(s, b, 'redeem', 'unrecognized'))
    const updated = change(s, b, 'redeem', role)
    assert.equal(updated.reward.by, role)
    assert.equal(updated.total, 900)
    assert.equal(points(s), 100)
    assert.throws(() => change(s, b, 'redeem', role))
    assert.equal(points(s), 100)
  }
})
test('Reject insufficient points, pending requests, kids, paid and unlinked bookings', () => {
  const short = sample(9)
  assert.throws(() => change(short.s, short.b, 'redeem'), /100 points/)
  const { s, b } = sample()
  for (const o of [
    create(s, b.start + 1, member, 0, 1, 'guest'),
    create(s, b.start, member, 1),
    create(s, b.start, member, 2),
    create(s, b.start + 2, null),
  ]) {
    assert.throws(() => change(s, o, 'redeem'))
  }
  change(s, b, 'payment', 'cashier', payment(901))
  assert.throws(() => change(s, b, 'redeem'), /still be due/)
  change(s, b, 'payment', 'cashier', payment(99))
  assert.throws(() => change(s, b, 'redeem'))
  assert.equal(points(s), 100)
})
test('Reversal follows refund and cancellation, and the points cannot be spent twice', () => {
  const { s, b } = sample()
  const another = create(s, b.start + 2)
  change(s, b, 'redeem')
  assert.throws(() => change(s, another, 'redeem'))
  change(s, b, 'payment', 'cashier', payment(300))
  assert.throws(() => change(s, b, 'cancel', 'owner'), /Refund/)
  assert.equal(points(s), 0)
  change(s, b, 'payment', 'owner', payment(300, true))
  const reversed = change(s, b, 'cancel', 'admin')
  assert.equal(discount(reversed), 0)
  assert.equal(reversed.total, 1000)
  assert.equal(points(s), 100)
  assert.throws(() => change(s, b, 'cancel', 'owner'))
  change(s, another, 'redeem')
  assert.equal(points(s), 0)
})
test('Charged price, amount due, receipts, sales and chart all reconcile after redemption', () => {
  const { s, b } = sample()
  const day = b.start - 9
  change(s, b, 'redeem')
  assert.throws(() => change(s, b, 'payment', 'cashier', payment(1000)))
  change(s, b, 'payment', 'cashier', payment(900))
  change(s, b, 'complete')
  const rpt = summary(s, day, day + 24)
  assert.deepEqual([rpt.sales, rpt.cash, rpt.net, rpt.due], [900, 900, 900, 0])
  assert.equal(trend(s, day, 1)[0].sales, 900)
  const me = project(s, 'guest', member)
  assert.equal(me.member.points, 10)
  assert.equal(me.member.visits[0].total, 900)
  assert.equal(me.member.visits[0].payments[0].reference, '')
  assert.equal(me.member.visits[0].key, '')
  assert.equal(me.bookings.length, 0)
  assert.throws(() => change(s, b, 'cancel', 'owner'))
})
test('Pakistani mobile numbers use a single local format and reject invalid input', () => {
  for (const phone of ['+92 300 0000000', '923000000000', '0300-0000000'])
    assert.equal(memberPhone(phone), member.phone)
  for (const invalid of [
    '03000',
    '004411111111',
    '03abc444444',
    '+9203000000000',
    null,
  ])
    assert.throws(() => memberPhone(invalid))
})
test('An expired counter session cannot silently create a guest booking', () => {
  const s = empty()
  assert.throws(
    () =>
      act(
        s,
        {
          action: 'book',
          key: uid(),
          expectedRole: 'cashier',
          start: first,
          duration: 1,
          a: 0,
          qty: 1,
          total: 1000,
          method: 'Cash in hand',
          name: 'Fixture',
          phone: member.phone,
        },
        'guest',
        first - 1,
      ),
    /Session changed/,
  )
  assert.equal(s.bookings.length, 0)
})
