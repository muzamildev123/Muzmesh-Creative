begin;

create function public.read_public_planning_board()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with workspace as (
    select data, revision from public.planning_workspace where id = 1
  ), allowed_fields(kind, names, relations) as (
    values
      ('goals', array['Goal','Area','Status','date:Month:start','Target','Current','Measure','Owner'], array['Owner']),
      ('tasks', array['Task','Category','Status','Priority','date:Due:start','date:Planned for:start','Goal','Milestone','Owner'], array['Goal','Milestone','Owner']),
      ('milestones', array['Milestone','Category','date:Due:start','Done','Weekly','Daily','Goal','Owner'], array['Goal','Owner'])
  ), projected as (
    select allowed.kind, records.ordinality, jsonb_build_object(
      'id', md5(replace(lower(records.record->>'id'), '-', '')),
      'fields', coalesce((
        select jsonb_object_agg(field.key, case when field.key = any(allowed.relations) then
          coalesce((
            select jsonb_agg(md5(replace(lower(link[1]), '-', '')))
            from regexp_matches(field.value::text, '([0-9a-f]{8}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{12})', 'gi') as link
          ), '[]'::jsonb)
          else field.value end)
        from jsonb_each(records.record->'fields') as field
        where field.key = any(allowed.names)
      ), '{}'::jsonb)
    ) as record
    from workspace cross join allowed_fields as allowed
    cross join lateral jsonb_array_elements(workspace.data->allowed.kind) with ordinality as records(record, ordinality)
  )
  select jsonb_build_object(
    'revision', workspace.revision,
    'people', coalesce((
      select jsonb_object_agg(md5(replace(lower(person.key), '-', '')),
        regexp_replace(btrim(person.value), '([^[:space:]])[^[:space:]]*', '\1', 'g'))
      from jsonb_each_text(workspace.data->'people') as person
    ), '{}'::jsonb),
    'archive', '[]'::jsonb,
    'goals', coalesce((select jsonb_agg(record order by ordinality) from projected where kind = 'goals'), '[]'::jsonb),
    'tasks', coalesce((select jsonb_agg(record order by ordinality) from projected where kind = 'tasks'), '[]'::jsonb),
    'milestones', coalesce((select jsonb_agg(record order by ordinality) from projected where kind = 'milestones'), '[]'::jsonb)
  )
  from workspace;
$$;

revoke all on function public.read_public_planning_board() from public;
grant execute on function public.read_public_planning_board() to anon, authenticated;

commit;
