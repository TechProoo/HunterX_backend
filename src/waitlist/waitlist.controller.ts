import { Body, Controller, Get, HttpCode, Logger, NotFoundException, Post, ServiceUnavailableException } from '@nestjs/common'
import { SkipThrottle } from '@nestjs/throttler'
import { parseEntry, parseExtra } from './entry.js'
import { WaitlistService } from './waitlist.service.js'

@Controller()
export class WaitlistController {
  private readonly log = new Logger(WaitlistController.name)

  constructor(private readonly waitlist: WaitlistService) {}

  @Post('waitlist')
  @HttpCode(200)
  async join(@Body() body: unknown) {
    const token = await this.waitlist.join(parseEntry(body))
    return token ? { already: false, token } : { already: true }
  }

  @Post('waitlist/answers')
  @HttpCode(200)
  async answers(@Body() body: unknown) {
    if (!(await this.waitlist.addAnswers(parseExtra(body)))) throw new NotFoundException()
    return { ok: true }
  }

  @Get('health')
  @SkipThrottle()
  async health() {
    try {
      await this.waitlist.ping()
      return { ok: true }
    } catch (e) {
      this.log.error(e instanceof Error ? e.message : e)
      throw new ServiceUnavailableException('Database is not reachable')
    }
  }
}
