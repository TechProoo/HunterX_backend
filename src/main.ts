import { createApp } from './app.js'
import { env } from './config.js'

async function main() {
  try {
    process.loadEnvFile()
  } catch {
    // No .env file. The host sets the variables instead.
  }
  const app = await createApp()
  app.enableShutdownHooks()
  await app.listen(Number(env('PORT', '3000')))
}

main().catch((e: unknown) => {
  console.error(e instanceof Error ? e.message : e)
  process.exit(1)
})
