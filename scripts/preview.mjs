import { build } from 'esbuild'
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'
const result = await build({
  entryPoints: ['scripts/standalone.tsx'],
  minify: true,
  jsx: 'automatic',
  define: { 'process.env.NODE_ENV': '"production"' },
  bundle: true,
  write: false,
})
const js = result.outputFiles[0].text.replaceAll(/<\/script/gi, '<\\/script')
const file = (name, mime) =>
  'data:' +
  mime +
  ';base64,' +
  readFileSync('public/' + name).toString('base64')
const photos = Object.fromEntries(
  ['samundri', 'turf', 'front', 'pitch', 'venue', 'badge'].map((n) => {
    const name = n + (n === 'badge' ? '.png' : '.webp')
    return [name, file(name, 'image/' + name.split('.')[1])]
  }),
)
const css = [
  'styles',
  'venue',
  'desk',
  'club',
  'matchday',
  'owner6',
  'calendar7',
  'counter8',
  'invoice8',
  'stadium',
  'welcome',
]
  .map((n) => readFileSync('app/' + n + '.css', 'utf8'))
  .join('\n')
  .replace(
    /url\('\/(\w+.woff2)'\)/g,
    (_, name) => "url('" + file(name, 'font/woff2') + "')",
  )
const licenses = ['Barlow-License.txt', 'Jakarta-License.txt']
  .map((n) => readFileSync('public/' + n, 'utf8'))
  .join('\n')
const output =
  '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Star Premium Sports Hub | Local demo</title><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>' +
  css +
  '</style></head><body><div id="hub"></div><script>window.starAssets=' +
  JSON.stringify(photos) +
  ';\n' +
  js +
  '</script><!-- ' +
  licenses.replaceAll('--', '- -') +
  ' --></body></html>'
mkdirSync('out', { recursive: true })
writeFileSync('out/StarHub-Demo.html', output)
console.log('Offline demo built', output.length)
