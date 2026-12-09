begin;

create table public.workspace_members (
  user_id uuid primary key references auth.users(id) on delete cascade,
  added_at timestamptz not null default now()
);

alter table public.workspace_members enable row level security;
revoke all on public.workspace_members from public, anon, authenticated;
grant select (user_id) on public.workspace_members to authenticated;

create policy "Members can read their own membership"
on public.workspace_members for select to authenticated
using (user_id = (select auth.uid()));

create table public.workspace_entries (
  id uuid primary key default gen_random_uuid(),
  tool text not null,
  kind text not null,
  title text not null check (char_length(btrim(title)) between 1 and 240),
  status text not null,
  owner text not null default '' check (char_length(owner) <= 120),
  due_on date,
  notes text not null default '' check (char_length(notes) <= 16000),
  external_id text,
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint workspace_entry_external_identity unique (tool, external_id),
  constraint workspace_entry_kind_and_status check (
    (tool = 'work' and kind in ('Goal', 'Milestone', 'Task') and status in ('Planned', 'In progress', 'Blocked', 'Done'))
    or (tool = 'sales' and kind = 'Prospect' and status in ('To contact', 'Contacted', 'Replied', 'Won', 'Closed'))
    or (tool = 'calendar' and kind = 'Post' and status in ('Idea', 'Drafting', 'Ready', 'Published'))
    or (tool = 'log' and kind in ('Decision', 'Handoff') and status = 'Recorded' and due_on is null)
  )
);

create index workspace_entries_order on public.workspace_entries (updated_at desc, id);

create function public.stamp_workspace_entry()
returns trigger language plpgsql set search_path = ''
as $$
begin
  new.updated_at = clock_timestamp();
  return new;
end;
$$;

revoke all on function public.stamp_workspace_entry() from public, anon, authenticated;
create trigger stamp_workspace_entry before update on public.workspace_entries
for each row execute function public.stamp_workspace_entry();

alter table public.workspace_entries enable row level security;
revoke all on public.workspace_entries from public, anon, authenticated;
grant select on public.workspace_entries to authenticated;
grant insert (tool, kind, title, status, owner, due_on, notes) on public.workspace_entries to authenticated;
grant update (kind, title, status, owner, due_on, notes) on public.workspace_entries to authenticated;

create policy "Members read workspace entries"
on public.workspace_entries for select to authenticated
using (exists (select 1 from public.workspace_members where user_id = (select auth.uid())));

create policy "Members create workspace entries"
on public.workspace_entries for insert to authenticated
with check (exists (select 1 from public.workspace_members where user_id = (select auth.uid())));

create policy "Members update workspace entries"
on public.workspace_entries for update to authenticated
using (exists (select 1 from public.workspace_members where user_id = (select auth.uid())))
with check (exists (select 1 from public.workspace_members where user_id = (select auth.uid())));

commit;
