import { BadRequestException } from '@nestjs/common'

export type Role = 'renter' | 'agent'

export interface Entry {
  role: Role
  name: string
  whatsapp: string
  area: string
  needed_when: string | null
  has_website: string | null
  source: string | null
}

export interface Extra {
  token: string
  budget: string | null
  wasted_most: string | null
  lost_deal: string | null
  intro_price: string | null
}

export const isRole = (v: unknown): v is Role => v === 'renter' || v === 'agent'

/** Turns 0801 234 5678, 801 234 5678 or +234 801 234 5678 into +2348012345678. Returns null if it cannot be a phone number. */
export function normalisePhone(input: string): string | null {
  if (!/^[\d\s()+.-]+$/.test(input)) return null
  const digits = input.replace(/\D/g, '').replace(/^00/, '')
  if (/^0[789]\d{9}$/.test(digits)) return `+234${digits.slice(1)}`
  if (/^[789]\d{9}$/.test(digits) && !input.includes('+')) return `+234${digits}`
  // People often keep the 0 after the country code.
  if (/^2340[789]\d{9}$/.test(digits)) return `+234${digits.slice(4)}`
  if (digits.startsWith('234')) return /^234[789]\d{9}$/.test(digits) ? `+${digits}` : null
  return /^[1-9]\d{9,14}$/.test(digits) ? `+${digits}` : null
}

/** For reading: +234 801 234 5678. The spaces also stop Excel from treating it as a sum. */
export const showPhone = (phone: string) => phone.replace(/^(\+234)(\d{3})(\d{3})(\d{4})$/, '$1 $2 $3 $4')

function text(v: unknown, max: number): string {
  if (typeof v !== 'string' || v.length > max) throw new BadRequestException('Invalid text')
  // Control characters are never real input, and Postgres cannot store some of them. New lines are kept.
  return v.replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').toWellFormed().trim()
}

function required(v: unknown, max: number, label: string): string {
  const s = text(v, max)
  if (!s) throw new BadRequestException(`${label} is required`)
  return s
}

const fields = (body: unknown) => (body ?? {}) as Record<string, unknown>

export function parseEntry(body: unknown): Entry {
  const b = fields(body)
  if (!isRole(b.role)) throw new BadRequestException('Invalid role')
  if (b.consent !== true) throw new BadRequestException('Consent is required')
  const whatsapp = normalisePhone(text(b.whatsapp, 30))
  if (!whatsapp) throw new BadRequestException('Invalid WhatsApp number')
  const source = typeof b.source === 'string' ? b.source.toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 40) : ''
  return {
    role: b.role,
    whatsapp,
    name: required(b.name, 80, 'Name'),
    area: required(b.area, 120, 'Area'),
    needed_when: b.role === 'renter' ? required(b.needed_when, 40, 'When') : null,
    has_website: b.role === 'agent' ? required(b.has_website, 40, 'Website') : null,
    source: source || null,
  }
}

export function parseExtra(body: unknown): Extra {
  const b = fields(body)
  if (typeof b.token !== 'string' || !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(b.token)) throw new BadRequestException('Invalid token')
  const optional = (v: unknown, max: number) => text(v ?? '', max) || null
  return {
    token: b.token,
    budget: optional(b.budget, 60),
    wasted_most: optional(b.wasted_most, 1500),
    lost_deal: optional(b.lost_deal, 1500),
    intro_price: optional(b.intro_price, 60),
  }
}
