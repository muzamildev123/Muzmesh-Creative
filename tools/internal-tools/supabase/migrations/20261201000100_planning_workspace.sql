begin;

create table public.planning_workspace (
  id smallint primary key default 1 check (id = 1),
  revision integer not null default 0 check (revision >= 0),
  data jsonb not null default '{"goals":[],"tasks":[],"milestones":[],"archive":[],"people":{}}',
  constraint planning_workspace_data_shape check ((
    jsonb_typeof(data) = 'object'
    and jsonb_typeof(data->'goals') = 'array'
    and jsonb_typeof(data->'tasks') = 'array'
    and jsonb_typeof(data->'milestones') = 'array'
    and jsonb_typeof(data->'archive') = 'array'
    and jsonb_typeof(data->'people') = 'object'
  ) is true)
);
insert into public.planning_workspace default values;

alter table public.planning_workspace enable row level security;
revoke all on public.planning_workspace from public, anon, authenticated;
grant select, update (data, revision) on public.planning_workspace to authenticated;

create policy "Members read planning data"
on public.planning_workspace for select to authenticated
using (exists (select 1 from public.workspace_members where user_id = (select auth.uid())));

create policy "Members update planning data"
on public.planning_workspace for update to authenticated
using (exists (select 1 from public.workspace_members where user_id = (select auth.uid())))
with check (exists (select 1 from public.workspace_members where user_id = (select auth.uid())));

create function public.check_planning_revision()
returns trigger language plpgsql set search_path = ''
as $$
begin
  if new.revision <> old.revision + 1 then
    raise exception 'Reload planning data before writing';
  end if;
  return new;
end;
$$;
revoke all on function public.check_planning_revision() from public, anon, authenticated;
create trigger check_planning_revision before update on public.planning_workspace
for each row execute function public.check_planning_revision();

commit;
