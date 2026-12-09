begin;

alter table public.planning_task_editors
  add column can_edit_board boolean not null default false;
grant select (can_edit_board) on public.planning_task_editors to authenticated;

create or replace function public.restrict_task_editor_changes()
returns trigger language plpgsql set search_path = '' as $$
begin
  if exists (select 1 from public.planning_task_editors
      where user_id = (select auth.uid()) and not can_edit_board)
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

commit;
