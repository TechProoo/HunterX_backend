// Runs the built app against a real, in-memory Postgres.
import assert from 'node:assert/strict'
import { spawn, spawnSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { after, before, test } from 'node:test'
import { PGlite } from '@electric-sql/pglite'
import { PGLiteSocketServer } from '@electric-sql/pglite-socket'

const API = 'http://127.0.0.1:3199'
const env = {
  ...process.env,
  DATABASE_URL: 'postgresql://postgres:postgres@127.0.0.1:5499/postgres',
  ADMIN_USER: 'admin', ADMIN_PASSWORD: 'a-long-test-password',
  ALLOWED_ORIGINS: 'http://localhost:5173', PORT: '3199', TRUST_PROXY: '1',
}
const auth = (p) => ({ Authorization: 'Basic ' + Buffer.from(`admin:${p}`).toString('base64') })
const good = auth(env.ADMIN_PASSWORD)
const post = (body, headers = {}, path = '/waitlist') =>
  fetch(`${API}${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) })

let db, socket, app

before(async () => {
  db = await PGlite.create()
  socket = new PGLiteSocketServer({ db, port: 5499, host: '127.0.0.1' })
  await socket.start()
  const run = (args) => new Promise((ok, no) => {
    const p = spawn(process.execPath, args, { env, stdio: 'inherit' })
    p.on('exit', (code) => (code ? no(new Error(`${args} exited with ${code}`)) : ok()))
  })
  await run(['scripts/migrate.mjs'])
  await run(['scripts/migrate.mjs']) // safe to run twice
  app = spawn(process.execPath, ['dist/main.js'], { env, stdio: ['ignore', 'ignore', 'inherit'] })
  for (let i = 0; i < 100; i++) {
    if (await fetch(`${API}/health`).then((r) => r.ok, () => false)) return
    await new Promise((r) => setTimeout(r, 200))
  }
  throw new Error('The app did not start')
})

after(async () => {
  app?.kill()
  await socket?.stop()
  await db?.close()
})

const renter = { role: 'renter', name: 'Ṣọlá', whatsapp: '0801 234 5678', area: 'Bodija', needed_when: 'Now', consent: true }
const agent = { role: 'agent', name: 'Ada', whatsapp: '0901-234-5678', area: 'Agbowo', has_website: 'No', consent: true }

test('people join once, and only they can add answers', async () => {
  const joined = await (await post({ ...renter, source: 'UI-Group<b>' })).json()
  assert.equal(joined.already, false)
  // The same number in other forms is recognised, gets no token, and changes nothing.
  for (const whatsapp of ['+234 801 234 5678', '8012345678', '+234 (0)801 234 5678', '002348012345678']) {
    assert.deepEqual(await (await post({ ...renter, whatsapp, name: 'Someone else' })).json(), { already: true }, whatsapp)
  }
  assert.equal((await post({ token: joined.token, budget: 'Above ₦1 million' }, {}, '/waitlist/answers')).status, 200)
  assert.equal((await post({ token: joined.token, wasted_most: 'Inspection\nfees' }, {}, '/waitlist/answers')).status, 200)
  assert.equal((await post({ token: '00000000-0000-4000-8000-000000000000', budget: 'x' }, {}, '/waitlist/answers')).status, 404)
  assert.equal((await post({ token: 'x' }, {}, '/waitlist/answers')).status, 400)
  assert.equal((await (await post(agent)).json()).already, false)
  const { rows } = await db.query('select name, whatsapp, needed_when, has_website, source, budget, wasted_most, consented_at is not null as ok from waitlist order by id')
  assert.deepEqual(rows, [
    { name: 'Ṣọlá', whatsapp: '+2348012345678', needed_when: 'Now', has_website: null, source: 'ui-groupb', budget: 'Above ₦1 million', wasted_most: 'Inspection\nfees', ok: true },
    { name: 'Ada', whatsapp: '+2349012345678', needed_when: null, has_website: 'No', source: null, budget: null, wasted_most: null, ok: true },
  ])
})

test('bad input is refused', async () => {
  const ok = { ...agent, whatsapp: '08099999999' }
  for (const bad of [{ role: 'admin' }, { name: '  ' }, { name: 5 }, { name: 'x'.repeat(81) }, { whatsapp: '0801' }, { whatsapp: '+234 801 234 56' }, { whatsapp: '08099999999; drop' }, { whatsapp: undefined }, { area: '' }, { area: 'x'.repeat(121) }, { has_website: undefined }, { role: 'renter' }, { consent: false }, { consent: 'true' }]) {
    assert.equal((await post({ ...ok, ...bad })).status, 400, JSON.stringify(bad).slice(0, 60))
  }
  assert.equal((await post({ ...ok, area: 'x'.repeat(50_000) })).status, 413)
})

test('only the waitlist site is allowed by CORS', async () => {
  const preflight = (origin) => fetch(`${API}/waitlist`, { method: 'OPTIONS', headers: { Origin: origin, 'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'content-type' } })
  assert.equal((await preflight('http://localhost:5173')).headers.get('access-control-allow-origin'), 'http://localhost:5173')
  assert.equal((await preflight('https://evil.example')).headers.get('access-control-allow-origin'), null)
})

test('the private page needs the right password', async () => {
  for (const path of ['/admin', '/admin/waitlist.csv']) {
    assert.equal((await fetch(API + path)).status, 401)
    assert.equal((await fetch(API + path, { headers: auth('wrong') })).status, 401)
    assert.equal((await fetch(API + path, { headers: good })).status, 200)
  }
})

test('names are escaped on the page and safe in the CSV', async () => {
  await post({ ...agent, name: '=HYPERLINK("x")', whatsapp: '07011111111', area: '<script>alert(1)</script>\u0000' })
  const html = await (await fetch(`${API}/admin?role=agent`, { headers: good })).text()
  assert.ok(!html.includes('<script>'))
  assert.ok(html.includes('&lt;script&gt;'))
  assert.ok(html.includes('https://wa.me/2347011111111'))
  assert.ok(!html.includes('Ṣọlá'), 'the agents tab leaves out renters')
  const csv = Buffer.from(await (await fetch(`${API}/admin/waitlist.csv`, { headers: good })).arrayBuffer())
  assert.deepEqual([...csv.subarray(0, 3)], [0xef, 0xbb, 0xbf])
  assert.ok(csv.toString().includes(`"'=HYPERLINK(""x"")"`))
  assert.ok(csv.toString().includes('"Ṣọlá","+234 801 234 5678"'))
})

test('row level security is on', async () => {
  const { rows } = await db.query(`select relrowsecurity from pg_class where relname = 'waitlist'`)
  assert.equal(rows[0].relrowsecurity, true)
})

test('floods from one address are limited', async () => {
  const from = { 'X-Forwarded-For': '203.0.113.9' }
  const codes = await Promise.all(Array.from({ length: 70 }, () => post({}, from).then((r) => r.status)))
  assert.equal(codes.filter((c) => c === 429).length, 10)
})

test('X-Real-IP is only trusted on Railway', () => {
  const { visitorAddress } = createRequire(import.meta.url)('../dist/visitor.js')
  const req = { ip: '10.0.0.1', headers: { 'x-real-ip': '203.0.113.20' } }
  assert.equal(visitorAddress(req), '10.0.0.1')
  process.env.RAILWAY_ENVIRONMENT_NAME = 'production'
  assert.equal(visitorAddress(req), '203.0.113.20')
  assert.equal(visitorAddress({ ip: '10.0.0.1', headers: {} }), '10.0.0.1')
  delete process.env.RAILWAY_ENVIRONMENT_NAME
})

test('the app refuses to start with a weak password', () => {
  const r = spawnSync(process.execPath, ['dist/main.js'], { env: { ...env, ADMIN_PASSWORD: 'short', PORT: '3198' }, encoding: 'utf8', timeout: 15_000 })
  assert.equal(r.status, 1)
  assert.match(r.stdout + r.stderr, /at least 12 characters/)
})
