import 'reflect-metadata'
import { NestFactory } from '@nestjs/core'
import type { NestExpressApplication } from '@nestjs/platform-express'
import helmet from 'helmet'
import { AppModule } from './app.module.js'
import { env } from './config.js'

/** Builds the app. Used by main.ts, and by the Netlify function. */
export async function createApp() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { bodyParser: false, abortOnError: false })
  app.set('trust proxy', Number(env('TRUST_PROXY', '0')))
  app.use(helmet())
  app.useBodyParser('json', { limit: '16kb' })
  app.enableCors({
    origin: env('ALLOWED_ORIGINS', 'http://localhost:5173').split(',').map((o) => o.trim()),
    methods: ['POST'],
  })
  return app
}
