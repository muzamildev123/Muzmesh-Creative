begin;

create table public.calendar_documents (
  collection text not null check (collection in ('posts', 'settings', 'days', 'topics')),
  id text not null check (id ~ '^[a-zA-Z0-9_-]{1,160}$'),
  data jsonb not null check (jsonb_typeof(data) = 'object'),
  updated_at timestamptz not null default now(),
  primary key (collection, id)
);

create trigger stamp_calendar_document before update on public.calendar_documents
for each row execute function public.stamp_workspace_entry();

alter table public.calendar_documents enable row level security;
revoke all on public.calendar_documents from public, anon, authenticated;
grant select, delete on public.calendar_documents to authenticated;
grant insert (collection, id, data) on public.calendar_documents to authenticated;
grant update (data) on public.calendar_documents to authenticated;

create policy "Workspace members manage calendar documents"
on public.calendar_documents for all to authenticated
using (exists (select 1 from public.workspace_members where user_id = (select auth.uid())))
with check (exists (select 1 from public.workspace_members where user_id = (select auth.uid())));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('calendar-screenshots', 'calendar-screenshots', false, 20971520, array['image/png', 'image/jpeg', 'image/webp']);

create policy "Workspace members read calendar screenshots"
on storage.objects for select to authenticated
using (
  bucket_id = 'calendar-screenshots'
  and exists (select 1 from public.workspace_members where user_id = (select auth.uid()))
);

create policy "Workspace members upload calendar screenshots"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'calendar-screenshots'
  and exists (select 1 from public.workspace_members where user_id = (select auth.uid()))
);

commit;
