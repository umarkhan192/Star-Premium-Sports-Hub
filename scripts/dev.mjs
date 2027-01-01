import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const args = process.argv
  .slice(2)
  .filter((x) => x !== '--strictPort')
  .map((x) => (x === '--host' ? '--hostname' : x))
if (!args.includes('--hostname')) args.push('--hostname', '127.0.0.1')
const server = spawn(
  process.execPath,
  [require.resolve('next/dist/bin/next'), 'dev', '--webpack', ...args],
  { stdio: 'inherit', env: { ...process.env, NEXT_TELEMETRY_DISABLED: '1' } },
)
server.on('exit', (n) => process.exit(n || 0))
