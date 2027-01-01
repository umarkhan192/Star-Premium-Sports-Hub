import 'server-only'
import { Pool } from 'pg'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

let pool: Pool | undefined

export function database() {
  if (pool) return pool

  const connectionString = process.env.DATABASE_URL

  if (!connectionString) {
    throw new Error('Database configuration missing.')
  }

  const ca = process.env.DATABASE_CA ||
    readFileSync(join(process.cwd(), 'supabase-ca.crt'), 'utf8')

  pool = new Pool({
    connectionString,
    ssl: {
      ca,
      rejectUnauthorized: true,
    },
    max: 2,
    idleTimeoutMillis: 10000,
    connectionTimeoutMillis: 15000,
    allowExitOnIdle: true,
  })

  pool.on('error', () => {
    console.error('Database pool connection error.')
  })

  return pool
}
