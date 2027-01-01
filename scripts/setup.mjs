import { mkdirSync, writeFileSync, existsSync } from 'node:fs'
import { randomBytes, scryptSync } from 'node:crypto'
mkdirSync('data', { recursive: true })
if (existsSync('data/staff.json')) {
  console.log(
    'Staff accounts already exist. Your existing passwords remain unchanged.',
  )
} else {
  const users = {},
    passwords = {}
  for (const role of ['owner', 'admin', 'cashier']) {
    const salt = randomBytes(16).toString('hex')
    const password = randomBytes(14).toString('base64url')
    users[role] = { salt, hash: scryptSync(password, salt, 32).toString('hex') }
    passwords[role] = password
  }
  writeFileSync('data/staff.json', JSON.stringify(users), {
    flag: 'wx',
    mode: 0o600,
  })
  console.log(
    'Local development staff logins. Save passwords privately. Do not share screenshots.',
  )
  for (const role of Object.keys(users)) console.log(role, passwords[role])
}
