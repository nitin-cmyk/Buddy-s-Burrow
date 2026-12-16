-- Donors and donation records.
-- Written only by the server (service role) from /api/checkout and the
-- Stripe webhook. Admins can read them; nobody else can read or write.

create table if not exists public.donors (
  id                 uuid primary key default gen_random_uuid(),
  full_name          text not null,
  email              text not null unique,          -- stored lower-case
  phone              text,
  user_id            uuid references auth.users(id) on delete set null,  -- set when donor was logged in
  stripe_customer_id text,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

create table if not exists public.donations (
  id                         uuid primary key default gen_random_uuid(),
  donor_id                   uuid not null references public.donors(id) on delete restrict,
  amount                     numeric(10,2) not null check (amount > 0),
  currency                   text not null default 'usd',
  frequency                  text not null check (frequency in ('ONE_TIME', 'MONTHLY')),
  status                     text not null default 'pending'
                               check (status in ('pending', 'succeeded', 'failed', 'expired')),
  message                    text,
  stripe_checkout_session_id text unique,
  stripe_payment_intent_id   text,
  stripe_subscription_id     text,
  stripe_invoice_id          text unique,           -- set on monthly renewal payments
  parent_donation_id         uuid references public.donations(id),  -- renewal → first monthly donation
  paid_at                    timestamptz,
  subscription_canceled_at   timestamptz,           -- set on the first monthly donation when the donor cancels
  created_at                 timestamptz not null default now(),
  updated_at                 timestamptz not null default now()
);

create index if not exists donations_donor_id_idx        on public.donations (donor_id);
create index if not exists donations_subscription_id_idx on public.donations (stripe_subscription_id);
create index if not exists donations_status_created_idx  on public.donations (status, created_at desc);

-- Keep updated_at current
create or replace function public.set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists donors_set_updated_at on public.donors;
create trigger donors_set_updated_at before update on public.donors
  for each row execute function public.set_updated_at();

drop trigger if exists donations_set_updated_at on public.donations;
create trigger donations_set_updated_at before update on public.donations
  for each row execute function public.set_updated_at();

-- Row-level security: no public access. The service role bypasses RLS.
alter table public.donors    enable row level security;
alter table public.donations enable row level security;

drop policy if exists "Admins can read donors" on public.donors;
create policy "Admins can read donors" on public.donors
  for select using (
    exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );

drop policy if exists "Admins can read donations" on public.donations;
create policy "Admins can read donations" on public.donations
  for select using (
    exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );
