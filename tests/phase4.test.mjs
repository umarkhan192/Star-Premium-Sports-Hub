import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { build } from 'esbuild'
import { createRequire } from 'node:module'
import { renderToStaticMarkup } from 'react-dom/server'
import { createElement } from 'react'
import { empty, midnight, findOpening, price, hours } from '../lib/model.ts'

test('Landing page serves the edited image and four local originals without the old player banner', async () => {
  const compiled = await build({
    entryPoints: ['app/hub.tsx'],
    platform: 'node',
    bundle: true,
    jsx: 'automatic',
    packages: 'external',
    format: 'cjs',
    write: false,
  })
  const module = { exports: {} }
  const load = createRequire(import.meta.url)
  Function(
    'require',
    'module',
    'exports',
    compiled.outputFiles[0].text,
  )(load, module, module.exports)
  const html = renderToStaticMarkup(createElement(module.exports.default))
  assert.ok(html.includes('src="/samundri.webp"'))
  assert.match(html, /View original/)
  assert.ok(html.includes('Member login') && html.includes('Staff login'))
  assert.doesNotMatch(html, /cricket\.webp|play\.webp|your game\./i)
  for (const name of ['samundri', 'venue', 'pitch', 'turf', 'front']) {
    const file = readFileSync('public/' + name + '.webp')
    assert.equal(file.subarray(8, 12).toString(), 'WEBP')
    assert.ok(html.includes('/' + name + '.webp'))
  }
  for (const id of ['home', 'booking', 'events', 'gallery', 'contact']) {
    assert.ok(html.includes('id="' + id + '"'))
    assert.ok(html.includes('href="#' + id + '"'))
  }
})
test('Day and night shortcuts respect sold-out days, blocked evenings and midnight', () => {
  const c = empty().settings
  const today = midnight('2027-01-01')
  const occupied = new Set(hours(today + 6, 18))
  assert.equal(
    findOpening(occupied, 0, today + 10, 1, today + 48, c, 'Day'),
    today + 30,
  )
  assert.equal(
    findOpening(occupied, 0, today + 10, 1, today + 48, c, 'Night'),
    today + 24,
  )
  assert.equal(
    findOpening(occupied, 0, today + 10, 1, today + 24, c, 'Night'),
    null,
  )
  assert.equal(price(0, today + 30, c), 1000)
  assert.equal(price(0, today + 24, c), 1600)
})
test('Preview embeds the local venue images and uses the same landing stylesheet', () => {
  const preview = readFileSync('scripts/preview.mjs', 'utf8')
  for (const name of [
    'samundri',
    'pitch',
    'front',
    'turf',
    'venue',
    'badge',
    'club',
  ])
    assert.ok(preview.includes("'" + name + "'"))
  assert.ok(
    readFileSync('app/layout.tsx', 'utf8').includes("import './club.css'"),
  )
})
