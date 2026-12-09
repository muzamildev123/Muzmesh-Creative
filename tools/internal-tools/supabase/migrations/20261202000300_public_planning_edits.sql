begin;

create function public.planning_public_fields(p_kind text)
returns text[]
language sql immutable set search_path = ''
as $$
  select case p_kind
    when 'goals' then array['Goal','Area','Status','date:Month:start','Target','Current','Measure','Owner']
    when 'tasks' then array['Task','Category','Status','Priority','date:Due:start','date:Planned for:start','Goal','Milestone','Owner']
    when 'milestones' then array['Milestone','Category','date:Due:start','Done','Weekly','Daily','Goal','Owner']
  end;
$$;

create function public.planning_public_id(p_id text)
returns text
language sql immutable strict set search_path = ''
as $$ select md5(replace(lower(p_id), '-', '')); $$;

create function public.planning_relation_ids(p_value jsonb)
returns setof text
language sql immutable strict set search_path = ''
as $$
  select lower(replace(match[1], '-', ''))
  from regexp_matches(p_value::text, '([0-9a-f]{8}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{12})', 'gi') as match;
$$;

create function public.project_public_planning_record(p_kind text, p_record jsonb)
returns jsonb
language sql immutable set search_path = ''
as $$
  select jsonb_build_object(
    'id', public.planning_public_id(p_record->>'id'),
    'fields', coalesce((
      select jsonb_object_agg(field.key, case when field.key in ('Owner','Goal','Milestone')
          and (field.key = 'Owner'
            or field.key = 'Goal' and p_kind <> 'goals'
            or field.key = 'Milestone' and p_kind = 'tasks') then
        coalesce((select jsonb_agg(public.planning_public_id(id))
          from public.planning_relation_ids(field.value) as id), '[]'::jsonb)
        else field.value end)
      from jsonb_each(p_record->'fields') as field
      where field.key = any(public.planning_public_fields(p_kind))
    ), '{}'::jsonb)
  );
$$;

create or replace function public.read_public_planning_board()
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'revision', workspace.revision,
    'editable', has_function_privilege('anon', 'public.save_public_planning_change(integer,jsonb)', 'EXECUTE'),
    'people', coalesce((
      select jsonb_object_agg(public.planning_public_id(person.key),
        regexp_replace(btrim(person.value), '([^[:space:]])[^[:space:]]*', '\1', 'g'))
      from jsonb_each_text(workspace.data->'people') as person
    ), '{}'::jsonb),
    'archive', coalesce((
      select jsonb_agg(jsonb_build_object(
        'kind', archived.item->>'kind',
        'record', public.project_public_planning_record(archived.item->>'kind', archived.item->'record'),
        'archivedAt', archived.item->'archivedAt'
      ) order by archived.position)
      from jsonb_array_elements(workspace.data->'archive') with ordinality as archived(item, position)
      where archived.item->'publiclyArchived' = 'true'::jsonb
        and archived.item->>'kind' in ('tasks','milestones')
    ), '[]'::jsonb)
  ) || (
    select jsonb_object_agg(kind, coalesce((
      select jsonb_agg(public.project_public_planning_record(kind, entry.item) order by entry.position)
      from jsonb_array_elements(workspace.data->kind) with ordinality as entry(item, position)
    ), '[]'::jsonb))
    from unnest(array['goals','tasks','milestones']) as kind
  )
  from public.planning_workspace as workspace where workspace.id = 1;
$$;

create function public.save_public_planning_change(p_revision integer, p_command jsonb)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  action text := p_command->>'action';
  public_id text := p_command->>'id';
  kind text;
  row_index integer;
  archive_index integer;
  current_revision integer;
  board jsonb;
  item jsonb := '{}'::jsonb;
  fields jsonb := '{}'::jsonb;
  prior_fields jsonb := '{}'::jsonb;
  field record;
  normalized jsonb;
  references_to jsonb;
  resolved jsonb;
  title_key text;
  planned_day text;
  due_day date;
  monday date;
  selected_weekly_id text;
begin
  if jsonb_typeof(p_command) is distinct from 'object'
      or octet_length(p_command::text) > 8192
      or action is null or action not in ('create','update','archive','restore','weekly') then
    raise exception 'Invalid planning change.' using errcode = '22023';
  end if;

  select revision, data into current_revision, board from public.planning_workspace
    where id = 1 for update;
  if board is null or current_revision is distinct from p_revision then
    return null;
  end if;

  if action = 'create' then
    kind := p_command->>'kind';
    if public.planning_public_fields(kind) is null then
      raise exception 'Choose a planning item type.' using errcode = '22023';
    end if;
    item := jsonb_build_object('id', replace(gen_random_uuid()::text, '-', ''));
  elsif action = 'restore' then
    select archived.item->>'kind', archived.item->'record', archived.position - 1
    into kind, item, archive_index
    from jsonb_array_elements(board->'archive') with ordinality as archived(item, position)
    where archived.item->'publiclyArchived' = 'true'::jsonb
      and archived.item->>'kind' in ('tasks','milestones')
      and public.planning_public_id(archived.item->'record'->>'id') = public_id;
    if item is null then
      raise exception 'This item is no longer in public Trash.' using errcode = '22023';
    end if;
  elsif action in ('update','archive') then
    select collection, entry.item, entry.position - 1 into kind, item, row_index
    from unnest(array['goals','tasks','milestones']) as collection
    cross join lateral jsonb_array_elements(board->collection) with ordinality as entry(item, position)
    where public.planning_public_id(entry.item->>'id') = public_id;
    if item is null then
      raise exception 'This item is no longer on the board.' using errcode = '22023';
    end if;
  end if;

  if action in ('create','update') then
    if jsonb_typeof(p_command->'fields') is distinct from 'object' then
      raise exception 'Enter the item details.' using errcode = '22023';
    end if;
    prior_fields := coalesce(item->'fields', '{}'::jsonb);
    fields := prior_fields;
    title_key := case kind when 'goals' then 'Goal' when 'tasks' then 'Task' else 'Milestone' end;
    for field in select key, value from jsonb_each(p_command->'fields') loop
      if not field.key = any(public.planning_public_fields(kind)) then
        raise exception 'This field is available only in team mode.' using errcode = '22023';
      end if;
      normalized := field.value;
      if field.key = 'Owner' or field.key = 'Goal' and kind <> 'goals'
          or field.key = 'Milestone' and kind = 'tasks' then
        if normalized <> 'null'::jsonb then
          if jsonb_typeof(normalized) <> 'array' then
            raise exception 'Choose items from the board.' using errcode = '22023';
          end if;
          references_to := case field.key
            when 'Owner' then (select coalesce(jsonb_agg(id), '[]'::jsonb) from jsonb_object_keys(board->'people') as id)
            else (select coalesce(jsonb_agg(entry->'id'), '[]'::jsonb)
              from jsonb_array_elements(board->case field.key when 'Goal' then 'goals' else 'milestones' end) as entry)
          end;
          select coalesce(jsonb_agg(distinct ref.id), '[]'::jsonb) into resolved
          from jsonb_array_elements_text(references_to) as ref(id)
          where normalized ? public.planning_public_id(ref.id);
          if jsonb_array_length(resolved) <> jsonb_array_length(normalized) then
            raise exception 'Choose items from the board.' using errcode = '22023';
          end if;
          normalized := resolved;
        end if;
      elsif field.key like 'date:%:start' then
        if normalized <> 'null'::jsonb then
          if jsonb_typeof(normalized) <> 'string' or (normalized #>> '{}') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then
            raise exception 'Enter a valid date.' using errcode = '22023';
          end if;
          normalized := to_jsonb(((normalized #>> '{}')::date)::text);
        end if;
        fields := jsonb_set(fields, array[replace(field.key, ':start', ':is_datetime')], '0'::jsonb);
      elsif field.key in ('Target','Current') then
        if normalized <> 'null'::jsonb and
            (jsonb_typeof(normalized) <> 'number' or (normalized #>> '{}') !~ '^[0-9]{1,15}$') then
          raise exception 'Enter a non-negative whole number.' using errcode = '22023';
        end if;
      elsif normalized <> 'null'::jsonb then
        if jsonb_typeof(normalized) <> 'string' or length(normalized #>> '{}') > 200
            or field.key in ('Done','Weekly','Daily') and (normalized #>> '{}') not in ('__YES__','__NO__')
            or field.key = 'Priority' and (normalized #>> '{}') not in ('High','Normal','Low')
            or field.key = 'Status' and (
              kind = 'tasks' and (normalized #>> '{}') not in ('To do','Doing','Blocked','Done')
              or kind = 'goals' and (normalized #>> '{}') not in ('On track','At risk','Off track','Done')
            ) then
          raise exception 'Enter a valid value for this field.' using errcode = '22023';
        end if;
      end if;
      fields := jsonb_set(fields, array[field.key], normalized);
    end loop;
    if nullif(btrim(fields->>title_key), '') is null then
      raise exception 'Enter a name before saving.' using errcode = '22023';
    end if;
    if action = 'create' and (
      kind = 'goals' and fields->>'date:Month:start' is null
      or kind <> 'goals' and not exists (select 1 from public.planning_relation_ids(fields->'Goal'))
    ) then
      raise exception 'A goal or month is required.' using errcode = '22023';
    end if;
    item := item || jsonb_build_object('fields', fields);
  elsif action = 'restore' then
    fields := item->'fields';
    prior_fields := fields;
  end if;

  if action in ('create','update','restore') and kind = 'tasks' then
    planned_day := fields->>'date:Planned for:start';
    if planned_day is not null and exists (
      select 1 from public.planning_relation_ids(fields->'Owner') as owner
      where (action = 'restore' and left(planned_day, 10) >= current_date::text
        or action <> 'restore' and (planned_day is distinct from prior_fields->>'date:Planned for:start'
          or not exists (select 1 from public.planning_relation_ids(prior_fields->'Owner') as old_owner where old_owner = owner)))
        and (select count(*) from jsonb_array_elements(board->'tasks') as task
          where task->>'id' <> item->>'id'
            and left(task->'fields'->>'date:Planned for:start',10) = left(planned_day,10)
            and exists (select 1 from public.planning_relation_ids(task->'fields'->'Owner') as assignee where assignee = owner)) >= 3
    ) then
      if action <> 'restore' then
        raise exception 'An owner already has three tasks planned for that day.' using errcode = '22023';
      end if;
      item := jsonb_set(item, array['fields','date:Planned for:start'], 'null'::jsonb);
    end if;
  end if;

  if action in ('create','update','restore') and kind = 'milestones' then
    if fields->>'Daily' in ('__YES__','true') then
      if fields->>'date:Due:start' is null or nullif(fields->>'Category','') is null
          or fields->>'Weekly' in ('__YES__','true') then
        raise exception 'A daily goal needs a date and category.' using errcode = '22023';
      end if;
      if exists (select 1 from jsonb_array_elements(board->'milestones') as milestone
        where milestone->>'id' <> item->>'id' and milestone->'fields'->>'Daily' in ('__YES__','true')
          and left(milestone->'fields'->>'date:Due:start',10) = left(fields->>'date:Due:start',10)
          and milestone->'fields'->>'Category' = fields->>'Category') then
        raise exception 'This category already has a goal for that day.' using errcode = '22023';
      end if;
    elsif fields->>'Weekly' in ('__YES__','true') and (action in ('create','restore')
        or fields->>'Weekly' is distinct from prior_fields->>'Weekly'
        or fields->>'date:Due:start' is distinct from prior_fields->>'date:Due:start') then
      due_day := left(fields->>'date:Due:start',10)::date;
      if due_day is null then
        raise exception 'A weekly milestone needs a due date.' using errcode = '22023';
      end if;
      monday := date_trunc('week', due_day::timestamp)::date;
      selected_weekly_id := item->>'id';
      if action = 'restore' and exists (
        select 1 from jsonb_array_elements(board->'milestones') as other
        where other->'fields'->>'Weekly' in ('__YES__','true')
          and left(other->'fields'->>'date:Due:start',10) between monday::text and (monday + 6)::text
      ) then
        item := jsonb_set(item, array['fields','Weekly'], '"__NO__"'::jsonb);
        monday := null;
      end if;
    end if;
  end if;

  case action
    when 'create' then
      board := jsonb_set(board, array[kind], (board->kind) || jsonb_build_array(item));
    when 'update' then
      board := jsonb_set(board, array[kind,row_index::text], item);
    when 'archive' then
      if kind not in ('tasks','milestones') then
        raise exception 'Only tasks and milestones can be moved to Trash.' using errcode = '22023';
      end if;
      board := jsonb_set(board, array[kind], (board->kind) - row_index);
      board := jsonb_set(board, '{archive}', jsonb_build_array(jsonb_build_object(
        'kind', kind, 'record', item, 'archivedAt', now(), 'publiclyArchived', true
      )) || (board->'archive'));
    when 'restore' then
      board := jsonb_set(board, array[kind], (board->kind) || jsonb_build_array(item));
      board := jsonb_set(board, '{archive}', (board->'archive') - archive_index);
    when 'weekly' then
      if (p_command->>'firstDay') is null or (p_command->>'firstDay') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then
        raise exception 'Choose a week.' using errcode = '22023';
      end if;
      monday := (p_command->>'firstDay')::date;
      if extract(isodow from monday) <> 1 then
        raise exception 'Choose a week starting on Monday.' using errcode = '22023';
      end if;
      if nullif(public_id, '') is not null then
        select milestone->>'id' into selected_weekly_id
        from jsonb_array_elements(board->'milestones') as milestone
        where public.planning_public_id(milestone->>'id') = public_id
          and coalesce(milestone->'fields'->>'Daily', '__NO__') not in ('__YES__','true')
          and left(milestone->'fields'->>'date:Due:start',10) between monday::text and (monday + 6)::text;
        if selected_weekly_id is null then
          raise exception 'That milestone is no longer available for this week.' using errcode = '22023';
        end if;
      end if;
  end case;

  if monday is not null then
    board := jsonb_set(board, '{milestones}', (
      select coalesce(jsonb_agg(case when coalesce(entry.item->'fields'->>'Daily', '__NO__') not in ('__YES__','true')
        and left(entry.item->'fields'->>'date:Due:start',10) between monday::text and (monday + 6)::text then
          jsonb_set(entry.item, '{fields,Weekly}', to_jsonb(case when entry.item->>'id' = selected_weekly_id
            then '__YES__' else '__NO__' end))
        else entry.item end order by entry.position), '[]'::jsonb)
      from jsonb_array_elements(board->'milestones') with ordinality as entry(item, position)
    ));
  end if;

  update public.planning_workspace set data = board, revision = current_revision + 1 where id = 1;
  return public.read_public_planning_board();
end;
$$;

revoke all on function
  public.planning_public_fields(text),
  public.planning_public_id(text),
  public.planning_relation_ids(jsonb),
  public.project_public_planning_record(text,jsonb),
  public.save_public_planning_change(integer,jsonb)
from public, anon, authenticated;
grant execute on function public.save_public_planning_change(integer,jsonb) to anon;

commit;
