import test from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { build } from 'esbuild'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { act, paid, pointsFor, uid } from '../lib/model.ts'

async function load(entry) {
  const buildResult = await build({
    entryPoints: [entry],
    platform: 'node',
    bundle: true,
    jsx: 'automatic',
    packages: 'external',
    format: 'cjs',
    write: false,
  })
  const mod = { exports: {} }
  Function(
    'require',
    'module',
    'exports',
    buildResult.outputFiles[0].text,
  )(createRequire(import.meta.url), mod, mod.exports)
  return mod.exports
}

const { VisitorTour, BookingChoice } = await load('app/welcome.tsx')
const { demoMember, practiceDay, lessonsFor } = await load(
  'app/staff-demo/lessons.ts',
)

test('Visitor tour has a skip action, language switch and a clear starting point', () => {
  const html = renderToStaticMarkup(
    createElement(VisitorTour, { member: false }),
  )
  for (const label of [
    'Start tour',
    'Skip tour',
    'Roman Urdu',
    'Close tour',
    'Step 1 of 6',
  ])
    assert.ok(html.includes(label))
})

test('Booking choice keeps the slot visible, offers all three paths and only promises cricket points', () => {
  for (const cricket of [true, false]) {
    const html = renderToStaticMarkup(
      createElement(BookingChoice, {
        activity: cricket ? 'Indoor cricket' : 'Slides',
        cricket,
        when: 'Tomorrow 3 PM',
        price: 'Rs. 500',
      }),
    )
    for (const label of [
      'Tomorrow 3 PM',
      'Rs. 500',
      'Create account',
      'Already a member? Sign in',
      'Continue as guest',
    ])
      assert.ok(html.includes(label))
    assert.equal(html.includes('10 points'), cricket)
  }
})

test('Training offers actionable instructions and compatible examples for every staff role', () => {
  const data = practiceDay()
  for (const [role, count] of [
    ['cashier', 8],
    ['admin', 16],
    ['owner', 18],
  ]) {
    const lessons = lessonsFor(role)
    const ids = new Set(lessons.map((l) => l.id))
    assert.equal(ids.size, count)
    for (const l of lessons) {
      assert.ok(l.target && l.en && l.ur)
      if (l.ref) assert.ok(data.bookings.some((b) => b.id === 'DEMO-' + l.ref))
    }
    for (const id of ['config', 'refund'])
      assert.equal(ids.has(id), role === 'owner')
    for (const id of ['confirm', 'reschedule', 'publish', 'expense', 'count'])
      assert.equal(ids.has(id), role !== 'cashier')
    for (const id of ['payment', 'alerts', 'redeem', 'book', 'receipt'])
      assert.ok(ids.has(id))
  }
})

test('Approving, moving and refunding examples respects staff roles and a fresh practice day resets them', () => {
  const data = practiceDay()
  const find = (id, source = data) =>
    source.bookings.find((b) => b.id === 'DEMO-' + id)
  const confirm = { action: 'confirm', id: 'DEMO-REQUEST' }
  assert.throws(() => act(data, confirm, 'cashier'))
  act(data, confirm, 'admin')
  assert.equal(find('REQUEST').status, 'Confirmed')
  const newTime = find('MOVE').start + 1
  act(data, { action: 'reschedule', id: 'DEMO-MOVE', start: newTime }, 'admin')
  assert.equal(find('MOVE').start, newTime)
  const refund = {
    action: 'payment',
    id: 'DEMO-REFUND',
    tx: uid(),
    method: 'Cash in hand',
    amount: 500,
    refund: true,
    reference: 'Practice cancellation',
  }
  assert.throws(() => act(data, refund, 'admin'))
  act(data, refund, 'owner')
  assert.equal(paid(find('REFUND')), 0)
  const fresh = practiceDay()
  assert.equal(find('REQUEST', fresh).status, 'Pending')
  assert.equal(paid(find('REFUND', fresh)), 500)
})

test('Cashier can practise rewards, partial payment and completing a paid visit', () => {
  const data = practiceDay()
  assert.equal(pointsFor(data.bookings, demoMember.id), 100)
  act(data, { action: 'redeem', id: 'DEMO-POINTS' }, 'cashier')
  assert.equal(pointsFor(data.bookings, demoMember.id), 0)
  const slip = act(
    data,
    {
      action: 'payment',
      id: 'DEMO-PAY',
      tx: uid(),
      method: 'Cash in hand',
      amount: 300,
      reference: '',
    },
    'cashier',
  )
  assert.equal(paid(slip), 300)
  assert.ok(slip.total > paid(slip))
  assert.equal(
    act(data, { action: 'complete', id: 'DEMO-FINISH' }, 'cashier').status,
    'Completed',
  )
})
