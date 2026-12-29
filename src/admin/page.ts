import { showPhone, type Role } from '../waitlist/entry.js'
import type { WaitlistRow } from '../waitlist/waitlist.service.js'

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

const when = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Africa/Lagos' })

/** People who need a place now stand out, because they should hear from you first. */
function details(r: WaitlistRow) {
  if (r.role === 'agent') return `Agent<br><small>Website: ${esc(r.has_website ?? 'not asked')}</small>`
  const when = esc(r.needed_when ?? 'not asked')
  return `Renter<br>${r.needed_when === 'Now' ? '<b class="now">Needs a place now</b>' : `<small>Needs a place: ${when}</small>`}`
}

function answers(r: WaitlistRow) {
  const pairs = r.role === 'agent'
    ? [['Lost last deal', r.lost_deal], ['Would pay', r.intro_price]]
    : [['Budget', r.budget], ['Wasted most', r.wasted_most]]
  return pairs.filter(([, v]) => v).map(([k, v]) => `<small>${k}:</small> ${esc(v!)}`).join('<br>')
}

export function renderPage(role: Role | undefined, rows: WaitlistRow[], counts: Record<Role, number>) {
  const tab = (r: Role | undefined, label: string, n: number) =>
    `<a href="/admin${r ? `?role=${r}` : ''}"${r === role ? ' aria-current="page"' : ''}>${label} <b>${n}</b></a>`

  const table = `<table><thead><tr><th>Name</th><th>WhatsApp</th><th>Area</th><th>Details</th><th>Answers</th><th>From</th><th>Joined</th></tr></thead><tbody>${rows.map((r) => `<tr>
<td>${esc(r.name)}</td>
<td><a href="https://wa.me/${r.whatsapp.slice(1)}" target="_blank" rel="noreferrer">${showPhone(r.whatsapp)}</a></td>
<td>${esc(r.area ?? '')}</td>
<td>${details(r)}</td>
<td>${answers(r)}</td>
<td>${esc(r.source ?? '')}</td>
<td><time>${when.format(r.created_at)}</time></td></tr>`).join('')}</tbody></table>`

  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex">
<title>HunterX waitlist</title>
<style>
:root{color-scheme:dark;--bg:#060608;--surface:#131316;--line:#2a2a30;--text:#f6f6f7;--soft:#a5a5ae;--accent:#ff6a1a;font:16px/1.5 system-ui,sans-serif;background:var(--bg);color:var(--text)}
*{box-sizing:border-box;margin:0}body{max-width:1320px;margin:auto;padding:32px 20px 80px}td a{color:var(--accent)}
:focus-visible{outline:2px solid var(--text);outline-offset:3px}h1{font-size:1.75rem;font-weight:600}
nav{display:flex;flex-wrap:wrap;gap:10px;margin:20px 0 28px}nav a{padding:10px 16px;border:1px solid var(--line);border-radius:10px;color:var(--text);text-decoration:none}
nav a[aria-current]{background:var(--surface);border-color:var(--accent)}nav .csv{margin-left:auto;background:var(--accent);border-color:var(--accent);color:#0a0a0c;font-weight:600}
.scroll{overflow-x:auto;border:1px solid var(--line);border-radius:14px;background:var(--surface)}table{width:100%;border-collapse:collapse}
th,td{padding:14px 18px;text-align:left;white-space:nowrap}td{vertical-align:top}td:nth-child(1),td:nth-child(3){white-space:normal;min-width:140px;overflow-wrap:anywhere}td:nth-child(5){white-space:pre-wrap;min-width:260px;overflow-wrap:anywhere}small{font-size:.9rem;color:var(--soft)}.now{color:var(--accent);font-weight:600}
th{font-weight:500;color:var(--soft)}tr+tr td,tbody tr:first-child td{border-top:1px solid var(--line)}time,.empty{color:var(--soft)}
</style></head><body>
<h1>Waitlist</h1>
<nav>${tab(undefined, 'Everyone', counts.renter + counts.agent)}${tab('renter', 'Renters', counts.renter)}${tab('agent', 'Agents', counts.agent)}<a class="csv" href="/admin/waitlist.csv${role ? `?role=${role}` : ''}">Download CSV</a></nav>
${rows.length ? `<div class="scroll">${table}</div>` : '<p class="empty">Nobody has joined yet. People appear here as soon as they sign up.</p>'}
</body></html>`
}
