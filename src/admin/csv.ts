import { showPhone } from '../waitlist/entry.js'
import type { WaitlistRow } from '../waitlist/waitlist.service.js'

const cell = (value: string) => {
  // Stops Excel and Sheets from running a name as a formula. Phone numbers are safe: they hold only digits and spaces.
  const safe = /^[=+\-@\t\r]/.test(value) && !/^\+[\d ]+$/.test(value) ? `'${value}` : value
  return `"${safe.replaceAll('"', '""')}"`
}

export function toCsv(rows: WaitlistRow[]): string {
  const lines = [
    ['Joined', 'Type', 'Name', 'WhatsApp', 'Area', 'Needs a place', 'Has a website', 'Budget', 'Wasted most time or money', 'Lost last deal because', 'Would pay for a ready client', 'Came from'],
    ...rows.map((r) => [r.created_at.toISOString(), r.role === 'renter' ? 'Renter' : 'Agent', r.name, showPhone(r.whatsapp), r.area,
      r.needed_when, r.has_website, r.budget, r.wasted_most, r.lost_deal, r.intro_price, r.source].map((v) => v ?? '')),
  ]
  // The leading mark tells Excel the file is UTF-8, so names with accents show correctly.
  return '\ufeff' + lines.map((l) => l.map(cell).join(',')).join('\r\n') + '\r\n'
}
