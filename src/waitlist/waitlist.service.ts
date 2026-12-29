import { Inject, Injectable } from '@nestjs/common'
import type { Pool } from 'pg'
import { DB } from '../database.js'
import type { Entry, Extra, Role } from './entry.js'

export type WaitlistRow = Entry & Omit<Extra, 'token'> & { created_at: Date }

@Injectable()
export class WaitlistService {
  constructor(@Inject(DB) private readonly db: Pool) {}

  /**
   * Adds the person and returns a private token for the questions that follow.
   * Returns null if the number is already on the list. The first entry is never changed.
   */
  async join(e: Entry): Promise<string | null> {
    const { rows } = await this.db.query<{ answer_token: string }>(
      `insert into public.waitlist (role, name, whatsapp, area, needed_when, has_website, source, consented_at)
       values ($1, $2, $3, $4, $5, $6, $7, now())
       on conflict (whatsapp) do nothing
       returning answer_token`,
      [e.role, e.name, e.whatsapp, e.area, e.needed_when, e.has_website, e.source],
    )
    return rows[0]?.answer_token ?? null
  }

  /** Adds the optional answers to the person who holds the token. Returns false if there is no such person. */
  async addAnswers(x: Extra): Promise<boolean> {
    const { rowCount } = await this.db.query(
      `update public.waitlist set
         budget = coalesce($2, budget), wasted_most = coalesce($3, wasted_most),
         lost_deal = coalesce($4, lost_deal), intro_price = coalesce($5, intro_price)
       where answer_token = $1`,
      [x.token, x.budget, x.wasted_most, x.lost_deal, x.intro_price],
    )
    return rowCount === 1
  }

  async list(role?: Role): Promise<WaitlistRow[]> {
    const { rows } = await this.db.query<WaitlistRow>(
      `select role, name, whatsapp, area, needed_when, has_website, source, budget, wasted_most, lost_deal, intro_price, created_at
       from public.waitlist where $1::text is null or role = $1 order by id desc`,
      [role ?? null],
    )
    return rows
  }

  async counts(): Promise<Record<Role, number>> {
    const { rows } = await this.db.query<{ role: Role; n: number }>(
      `select role, count(*)::int as n from public.waitlist group by role`,
    )
    return { renter: 0, agent: 0, ...Object.fromEntries(rows.map((r) => [r.role, r.n])) }
  }

  async ping() {
    await this.db.query('select answer_token from public.waitlist limit 1')
  }
}
