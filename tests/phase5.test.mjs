import test from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { build } from 'esbuild'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { empty } from '../lib/model.ts'

const bundle = await build({
  entryPoints: ['app/navigation.tsx'],
  platform: 'node',
  bundle: true,
  jsx: 'automatic',
  packages: 'external',
  format: 'cjs',
  write: false,
})
const navModule = { exports: {} }
Function(
  'require',
  'module',
  'exports',
  bundle.outputFiles[0].text,
)(createRequire(import.meta.url), navModule, navModule.exports)
const render = (overrides = {}) =>
  renderToStaticMarkup(
    createElement(navModule.exports.SiteNav, {
      settings: empty().settings,
      staff: false,
      active: 'home',
      ...overrides,
    }),
  )

test('Navigation connects all three disclosure buttons with unique panels and highlights the current section', () => {
  const html = render({ active: 'gallery' })
  const targets = [...html.matchAll(/aria-controls="([^"]+)"/g)].map(
    (m) => m[1],
  )
  assert.deepEqual(targets, ['activityList', 'loginList', 'menuSheet'])
  for (const target of targets)
    assert.equal(html.split('id="' + target + '"').length, 2)
  for (const name of ['home', 'booking', 'events', 'gallery', 'contact'])
    assert.ok(html.includes('href="#' + name + '"'))
  assert.equal(
    html.match(/href="#gallery" aria-current="location"/g)?.length,
    3,
  )
  assert.ok(html.includes('aria-label="Quick navigation"'))
  assert.ok(
    !render({ hideDock: true }).includes('aria-label="Quick navigation"'),
  )
})

test('Staff dashboard, guest slip, and member points are scoped to their navigation state', () => {
  const guest = render()
  for (const text of ['Member login', 'Staff login', 'Create account'])
    assert.ok(guest.includes(text))
  assert.doesNotMatch(guest, /My booking|Dashboard/)
  assert.match(render({ hasSlip: true }), /My booking/)
  const staff = render({ staff: true })
  assert.match(staff, /Dashboard/)
  assert.doesNotMatch(staff, /Member login|Create account|Staff login/)
  const member = render({
    member: { name: 'R & <Co>', id: 'S-101', points: 90 },
  })
  assert.match(member, /90 pts/)
  assert.match(member, /R &amp; &lt;Co&gt;/)
  assert.match(member, /My account/)
  assert.doesNotMatch(member, /Member login|Create account/)
})

test('Both activity lists reflect changed owner rates for the ground and kids', () => {
  const html = render({
    settings: {
      ...empty().settings,
      day: 1250,
      night: 1850,
      slides: 175,
      jumping: 200,
    },
  })
  for (const text of [
    'Rs. 1,250 day · Rs. 1,850 night',
    'Rs. 175 per child / hour',
    'Rs. 200 per child / hour',
  ])
    assert.equal(html.split(text).length, 3)
})

test('Footer keeps directions, venue contacts, training and account actions separate', () => {
  const footer = (props = {}) =>
    renderToStaticMarkup(createElement(navModule.exports.VenueFooter, props))
  const guest = footer()
  for (const label of [
    'id="contact"',
    'https://www.google.com/maps/',
    'tel:+923356260533',
    'mailto:starpremiumindoor@gmail.com',
    'https://wa.me/923356260533',
    'href="#home"',
    'Back to top',
    'Website tour',
    'Staff login',
    'href="/staff-demo"',
    'Website enquiries',
    'https://umar-portfolio-liart.vercel.app',
  ])
    assert.ok(guest.includes(label), label)
  const staff = footer({ staff: true })
  assert.match(staff, /Dashboard/)
  assert.doesNotMatch(staff, /Staff login/)
  assert.doesNotMatch(footer({ demo: true }), /href="\/staff-demo"/)
})
