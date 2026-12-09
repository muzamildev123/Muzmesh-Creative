begin;

create table public.planning_task_editors (
  user_id uuid primary key references auth.users(id) on delete cascade
);

alter table public.planning_task_editors enable row level security;
revoke all on public.planning_task_editors from public, anon, authenticated;
grant select (user_id) on public.planning_task_editors to authenticated;

create policy "Task editors read their grant"
on public.planning_task_editors for select to authenticated
using (user_id = (select auth.uid()));

create policy "Task editors read the planning board"
on public.planning_workspace for select to authenticated
using (exists (select 1 from public.planning_task_editors where user_id = (select auth.uid())));

create policy "Task editors can save tasks"
on public.planning_workspace for update to authenticated
using (exists (select 1 from public.planning_task_editors where user_id = (select auth.uid())))
with check (exists (select 1 from public.planning_task_editors where user_id = (select auth.uid())));

create function public.restrict_task_editor_changes()
returns trigger language plpgsql set search_path = '' as $$
begin
  if exists (select 1 from public.planning_task_editors where user_id = (select auth.uid()))
      and not exists (select 1 from public.workspace_members where user_id = (select auth.uid())) then
    if (new.data - 'tasks' - 'archive') is distinct from (old.data - 'tasks' - 'archive')
       or (select jsonb_agg(item order by position)
           from jsonb_array_elements(new.data->'archive') with ordinality as entry(item, position)
           where item->>'kind' is distinct from 'tasks')
          is distinct from
          (select jsonb_agg(item order by position)
           from jsonb_array_elements(old.data->'archive') with ordinality as entry(item, position)
           where item->>'kind' is distinct from 'tasks') then
      raise insufficient_privilege using message = 'This account can only edit tasks.';
    end if;
  end if;
  return new;
end;
$$;

revoke all on function public.restrict_task_editor_changes() from public, anon, authenticated;
create trigger restrict_task_editor_changes
before update on public.planning_workspace
for each row execute function public.restrict_task_editor_changes();

commit;
