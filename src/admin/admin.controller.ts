import { Controller, Get, Header, Query, UseGuards } from '@nestjs/common'
import { isRole } from '../waitlist/entry.js'
import { WaitlistService } from '../waitlist/waitlist.service.js'
import { AdminGuard } from './admin.guard.js'
import { toCsv } from './csv.js'
import { renderPage } from './page.js'

@Controller('admin')
@UseGuards(AdminGuard)
export class AdminController {
  constructor(private readonly waitlist: WaitlistService) {}

  @Get()
  @Header('Content-Type', 'text/html; charset=utf-8')
  @Header('Cache-Control', 'no-store')
  async page(@Query('role') query: unknown) {
    const role = isRole(query) ? query : undefined
    return renderPage(role, await this.waitlist.list(role), await this.waitlist.counts())
  }

  @Get('waitlist.csv')
  @Header('Content-Type', 'text/csv; charset=utf-8')
  @Header('Content-Disposition', 'attachment; filename="waitlist.csv"')
  @Header('Cache-Control', 'no-store')
  async csv(@Query('role') query: unknown) {
    return toCsv(await this.waitlist.list(isRole(query) ? query : undefined))
  }
}
