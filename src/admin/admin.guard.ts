import { createHash, timingSafeEqual } from 'node:crypto'
import { Injectable, UnauthorizedException, type CanActivate, type ExecutionContext } from '@nestjs/common'
import type { Request, Response } from 'express'
import { env } from '../config.js'

const hash = (s: string) => createHash('sha256').update(s).digest()

/** Asks the browser for a username and password. */
@Injectable()
export class AdminGuard implements CanActivate {
  private readonly expected: Buffer

  constructor() {
    const password = env('ADMIN_PASSWORD')
    if (password.length < 12) throw new Error('ADMIN_PASSWORD must be at least 12 characters.')
    this.expected = hash(`${env('ADMIN_USER', 'admin')}:${password}`)
  }

  canActivate(context: ExecutionContext): boolean {
    const http = context.switchToHttp()
    const [scheme, encoded = ''] = (http.getRequest<Request>().headers.authorization ?? '').split(' ')
    const given = Buffer.from(encoded, 'base64').toString('utf8')
    if (scheme.toLowerCase() === 'basic' && timingSafeEqual(hash(given), this.expected)) return true

    http.getResponse<Response>().setHeader('WWW-Authenticate', 'Basic realm="HunterX waitlist", charset="UTF-8"')
    throw new UnauthorizedException()
  }
}
