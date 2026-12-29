// Creates the tables. Safe to run more than once. Run "npm run build" first.
import { readdir, readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'

try { process.loadEnvFile() } catch { /* .env is optional when variables are set by the host */ }
const { createPool } = createRequire(import.meta.url)('../dist/database.js')

const pool = createPool()
const dir = new URL('../db/', import.meta.url)
for (const file of (await readdir(dir)).filter((f) => f.endsWith('.sql')).sort()) {
  await pool.query(await readFile(new URL(file, dir), 'utf8'))
  console.log(`Applied ${file}`)
}
await pool.end()
