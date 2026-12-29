import { Module } from '@nestjs/common'
import { APP_GUARD } from '@nestjs/core'
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler'
import { AdminController } from './admin/admin.controller.js'
import { DatabaseModule } from './database.js'
import { visitorAddress } from './visitor.js'
import { WaitlistController } from './waitlist/waitlist.controller.js'
import { WaitlistService } from './waitlist/waitlist.service.js'

@Module({
  imports: [
    DatabaseModule,
    // Per address, per minute. Kept generous because mobile networks put many people behind one address.
    ThrottlerModule.forRoot({
      throttlers: [{ ttl: 60_000, limit: 60 }],
      getTracker: (req) => visitorAddress(req as Parameters<typeof visitorAddress>[0]),
    }),
  ],
  controllers: [WaitlistController, AdminController],
  providers: [WaitlistService, { provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
