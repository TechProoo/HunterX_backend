/** Reads a setting, and stops the app with a clear message if a required one is missing. */
export function env(name: string, fallback?: string): string {
  const value = process.env[name] || fallback
  if (value === undefined) throw new Error(`${name} is not set. Copy .env.example to .env and fill it in.`)
  return value
}
