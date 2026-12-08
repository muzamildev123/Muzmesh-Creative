begin;

create function public.read_public_tasks()
returns table (title text, category text, status text, priority text, due_on text)
language sql
stable
security definer
set search_path = ''
as $$
  select
    task.fields->>'Task',
    task.fields->>'Category',
    task.fields->>'Status',
    task.fields->>'Priority',
    task.fields->>'date:Due:start'
  from public.planning_workspace as workspace
  cross join lateral pg_catalog.jsonb_to_recordset(workspace.data->'tasks') as task(fields jsonb)
  where workspace.id = 1 and nullif(btrim(task.fields->>'Task'), '') is not null
  order by case when task.fields->>'Status' = 'Done' then 1 else 0 end,
    nullif(task.fields->>'date:Due:start', '') nulls last,
    task.fields->>'Task';
$$;

revoke all on function public.read_public_tasks() from public;
grant execute on function public.read_public_tasks() to anon, authenticated;

commit;
