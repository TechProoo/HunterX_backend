// Runs the NestJS app as a Netlify Function, on /api/* and /admin.
import serverless from 'serverless-http'
import { createApp } from '../dist/app.js'

// A paused function comes back with dead database connections, so use each one once.
process.env.DATABASE_MAX_USES = '1'
// Short-lived functions belong on Supabase's transaction pooler, which is on another port.
process.env.DATABASE_URL = process.env.DATABASE_URL?.replace('.pooler.supabase.com:5432', '.pooler.supabase.com:6543')

let ready
const start = async () => {
  const app = await createApp()
  await app.init()
  return serverless(app.getHttpAdapter().getInstance(), { binary: false })
}

export default async (request, context) => {
  let handle
  try {
    handle = await (ready ??= start())
  } catch (e) {
    ready = undefined // Try again on the next request.
    console.error(e instanceof Error ? e.message : e)
    return Response.json({ message: 'The backend could not start. Check the function log.' }, { status: 500 })
  }

  const url = new URL(request.url)
  const result = await handle({
    httpMethod: request.method,
    path: url.pathname.replace(/^\/api(?=\/|$)/, '') || '/',
    queryStringParameters: Object.fromEntries(url.searchParams),
    headers: Object.fromEntries(request.headers),
    body: request.body ? await request.text() : '',
    isBase64Encoded: false,
    // The visitor's real address, for the rate limit.
    requestContext: { identity: { sourceIp: context.ip } },
  }, {})

  const headers = new Headers()
  for (const [k, v] of Object.entries({ ...result.headers, ...result.multiValueHeaders })) {
    for (const item of [v].flat()) headers.append(k, String(item))
  }
  const empty = result.statusCode === 204 || result.statusCode === 304
  return new Response(empty ? null : result.body, { status: result.statusCode, headers })
}

export const config = {
  path: ['/api/*', '/admin', '/admin/*'],
  // Netlify's own limit, because each copy of the function only counts the requests it sees.
  rateLimit: { windowLimit: 60, windowSize: 60, aggregateBy: ['ip', 'domain'] },
}
