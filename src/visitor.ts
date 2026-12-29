/**
 * The address a visitor is counted under for the rate limit. Railway puts it in X-Real-IP.
 * That header is only trusted there, because anywhere else a visitor could make it up.
 */
export function visitorAddress(req: { ip?: string; headers: Record<string, unknown> }): string {
  const real = process.env.RAILWAY_ENVIRONMENT_NAME ? req.headers['x-real-ip'] : undefined
  return typeof real === 'string' && real ? real : (req.ip ?? 'unknown')
}
