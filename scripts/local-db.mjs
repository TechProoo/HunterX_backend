// A throwaway Postgres for trying things out without Supabase. Data is kept in .localdb
import { PGlite } from '@electric-sql/pglite'
import { PGLiteSocketServer } from '@electric-sql/pglite-socket'

const db = await PGlite.create('./.localdb')
await new PGLiteSocketServer({ db, port: 5433, host: '127.0.0.1' }).start()
console.log('Local database ready. Use this in .env:')
console.log('DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5433/postgres')
