// Optional Windows-only tool. It never receives or prints a password on the command line.
import {
  readFileSync,
  writeFileSync,
  renameSync,
  existsSync,
  unlinkSync,
} from 'node:fs'
import { join } from 'node:path'
import { randomBytes, scryptSync } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { DatabaseSync } from 'node:sqlite'

export function rotate(dir, confirm) {
  const file = join(dir, 'staff.json')
  const roles = ['owner', 'admin', 'cashier']
  const existing = JSON.parse(readFileSync(file, 'utf8'))
  if (
    roles.some((role) => !existing[role]?.hash) ||
    Object.keys(existing).length !== 3
  )
    throw Error('Unexpected staff records. No changes made.')
  const next = {},
    lines = []
  for (const role of roles) {
    const salt = randomBytes(16).toString('hex'),
      pass = randomBytes(17).toString('base64url')
    next[role] = { salt, hash: scryptSync(pass, salt, 32).toString('hex') }
    lines.push(role + '    ' + pass)
  }
  if (!confirm(lines.join('\r\n'))) return false
  const temp = join(dir, '.new-staff-' + randomBytes(8).toString('hex'))
  const fileDB = join(dir, 'hub.db')
  let db
  try {
    writeFileSync(temp, JSON.stringify(next), { mode: 0o600, flag: 'wx' })
    if (existsSync(fileDB)) {
      db = new DatabaseSync(fileDB)
      db.exec('BEGIN IMMEDIATE')
      const rolesPresent = db
        .prepare('PRAGMA table_info(sessions)')
        .all()
        .some((col) => col.name === 'role')
      db.exec(
        rolesPresent
          ? "DELETE FROM sessions WHERE role IN ('owner','admin','cashier')"
          : 'DELETE FROM sessions',
      )
      db.exec('COMMIT')
    }
    if (readFileSync(file, 'utf8') !== JSON.stringify(existing))
      throw Error('Staff settings changed. Close the server before retrying.')
    renameSync(temp, file)
    return true
  } finally {
    db?.close()
    if (existsSync(temp)) unlinkSync(temp)
  }
}

if (process.argv[2] === '--windows-dialog') {
  if (process.platform !== 'win32')
    throw Error('Use RESET-STAFF.cmd on Windows.')
  const applied = rotate('data', (lines) => {
    const script = `
     $ErrorActionPreference='Stop'
     Add-Type -AssemblyName System.Windows.Forms
     $msg = "Save these NEW passwords privately before choosing Yes. Do not share this screen." + [Environment]::NewLine + [Environment]::NewLine + [Console]::In.ReadToEnd() + [Environment]::NewLine + [Environment]::NewLine + "Replace all three logins and sign out all staff? No keeps the current passwords."
     $answer = [System.Windows.Forms.MessageBox]::Show($msg, 'Star Premium Sports Hub - Private', 'YesNo', 'Warning', 'Button2')
     if($answer -eq 'Yes'){exit 0}
     exit 2
   `
    const prompt = spawnSync(
      'powershell.exe',
      ['-NoLogo', '-NoProfile', '-NonInteractive', '-STA', '-Command', script],
      { input: lines, stdio: ['pipe', 'ignore', 'ignore'] },
    )
    if (prompt.status === 2) return false
    if (prompt.status !== 0)
      throw Error('Could not show private dialog. No passwords changed.')
    return true
  })
  console.log(
    applied
      ? 'Staff passwords replaced. All staff sessions signed out.'
      : 'Cancelled. Staff passwords unchanged.',
  )
}
