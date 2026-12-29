import { readFileSync } from 'node:fs'
import { Global, Inject, Logger, Module, type OnApplicationShutdown } from '@nestjs/common'
import { Pool } from 'pg'
import { env } from './config.js'

export const DB = Symbol('DB')

export function createPool(): Pool {
  const url = new URL(env('DATABASE_URL'))
  // These would override the ssl options below.
  url.searchParams.delete('sslmode')
  const local = ['localhost', '127.0.0.1'].includes(url.hostname)
  const caFile = process.env.DATABASE_CA_FILE

  const pool = new Pool({
    connectionString: url.toString(),
    // Supabase signs its certificate with its own authority. Without that file the
    // connection is encrypted, but the server's identity is not checked.
    ssl: local ? false : caFile ? { ca: readFileSync(caFile, 'utf8') } : { rejectUnauthorized: false },
    max: Number(env('DATABASE_POOL_MAX', local ? '1' : '5')),
    maxUses: Number(env('DATABASE_MAX_USES', '0')) || Infinity,
    connectionTimeoutMillis: 10_000,
  })
  // An idle connection dropping must not take the whole app down.
  pool.on('error', (e) => new Logger('Database').error(e.message))
  return pool
}

@Global()
@Module({ providers: [{ provide: DB, useFactory: createPool }], exports: [DB] })
export class DatabaseModule implements OnApplicationShutdown {
  constructor(@Inject(DB) private readonly db: Pool) {}

  async onApplicationShutdown() {
    await this.db.end()
  }
}
