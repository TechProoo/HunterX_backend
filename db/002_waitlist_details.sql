alter table public.waitlist
  add column if not exists needed_when  text,         -- renters: Now, 1 to 3 months, Later
  add column if not exists has_website  text,         -- agents: Yes, No, Had one before
  add column if not exists source       text,         -- from links like ?from=ui-group
  add column if not exists consented_at timestamptz,  -- when they agreed to be contacted on WhatsApp
  add column if not exists budget       text,         -- the rest are the optional questions after joining
  add column if not exists wasted_most  text,
  add column if not exists lost_deal    text,
  add column if not exists intro_price  text,
  -- Given only to the browser that joined, so nobody else can add answers to this person.
  add column if not exists answer_token uuid not null unique default gen_random_uuid();

-- Numbers are stored with the plus sign: +2348012345678
update public.waitlist set whatsapp = '+' || whatsapp where whatsapp not like '+%';
