begin;

create table public.website_leads (
  id uuid primary key,
  created_at timestamptz not null default now(),
  source text not null check (source in ('/contact', '/#launch-brief')),
  name text not null,
  email text not null,
  company text not null,
  website text,
  industry text,
  budget text,
  needs text[] not null default '{}',
  timeline text,
  message text,
  building text
);

alter table public.website_leads enable row level security;
revoke all on public.website_leads from public, anon, authenticated, service_role;
grant insert, select (id) on public.website_leads to service_role;

commit;
