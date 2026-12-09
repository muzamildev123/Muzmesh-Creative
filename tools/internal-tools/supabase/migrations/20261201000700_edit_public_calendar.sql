begin;

create table public.calendar_public_post_edits (
  sequence bigint generated always as identity primary key,
  post_id text not null,
  revision uuid not null default gen_random_uuid() unique,
  data jsonb not null,
  saved_at timestamptz not null default now()
);

create index calendar_public_post_latest on public.calendar_public_post_edits (post_id, sequence desc);
alter table public.calendar_public_post_edits enable row level security;
revoke all on public.calendar_public_post_edits from public, anon, authenticated;

create function public.read_editable_public_calendar()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with baseline as (
    select doc.value as row
    from jsonb_array_elements(public.read_public_calendar()) as doc(value)
  ), latest_edits as (
    select distinct on (post_id) post_id, revision, data
    from public.calendar_public_post_edits
    order by post_id, sequence desc
  ), combined as (
    select baseline.row
    from baseline
    where baseline.row ->> 'collection' <> 'posts'
       or not exists (select 1 from latest_edits where post_id = baseline.row ->> 'id')
    union all
    select jsonb_build_object(
      'collection', 'posts', 'id', edit.post_id,
      'data', edit.data || jsonb_build_object('updatedAt', edit.revision)
    )
    from latest_edits as edit
    where edit.post_id like 'public-%'
       or exists (
         select 1 from baseline
         where baseline.row ->> 'collection' = 'posts' and baseline.row ->> 'id' = edit.post_id
       )
  )
  select coalesce(jsonb_agg(combined.row order by combined.row ->> 'collection', combined.row ->> 'id'), '[]'::jsonb)
  from combined;
$$;

create function public.save_public_calendar_post(p_id text, p_revision uuid, p_data jsonb)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_revision uuid;
  saved_revision uuid;
  safe_fields jsonb;
  post_date text := coalesce(p_data ->> 'date', '');
  post_time text := coalesce(p_data ->> 'time', '');
begin
  if p_id is null or p_id !~ '^[a-zA-Z0-9_-]{1,160}$'
     or p_data is null or jsonb_typeof(p_data) <> 'object' or pg_column_size(p_data) > 24576 then
    raise exception 'Invalid calendar post.' using errcode = '22023';
  end if;

  if char_length(coalesce(p_data ->> 'title', '')) > 240
     or char_length(coalesce(p_data ->> 'caption', '')) > 3000
     or char_length(coalesce(p_data ->> 'alt', '')) > 1200
     or coalesce(p_data ->> 'status', '') not in ('idea', 'drafting', 'design', 'ready', 'posted')
     or coalesce(p_data ->> 'channel', '') not in ('linkedin-company', 'linkedin-muzamil', 'linkedin-usama', 'linkedin-malik', 'x')
     or coalesce(p_data ->> 'goal', '') not in ('reach', 'orders')
     or coalesce(p_data ->> 'template', '') not in ('statement', 'oneFix', 'aeo', 'text', 'newsTake', 'list')
     or coalesce(p_data ->> 'pillar', '') not in ('', 'one-fix', 'aeo', 'generated', 'launch-kit', 'build')
     or coalesce(p_data ->> 'owner', '') not in ('', 'Muzamil', 'Usama', 'Malik')
     or (post_date <> '' and (post_date !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
          or post_date::date < date '1900-01-01' or post_date::date > date '2200-12-31'))
     or (post_time <> '' and post_time !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$') then
    raise exception 'Check the date, time, and post fields.' using errcode = '22023';
  end if;

  select coalesce(jsonb_object_agg(field.key, field.value), '{}'::jsonb)
  into safe_fields
  from jsonb_each(case when jsonb_typeof(p_data -> 'fields') = 'object' then p_data -> 'fields' else '{}'::jsonb end) as field(key, value)
  where field.key = any (array[
    'label', 'setup', 'payoff', 'problem', 'fix', 'engine', 'question', 'cited', 'why', 'takeaway',
    'news', 'take', 'source', 'head', 'headPayoff', 'items'
  ]) and jsonb_typeof(field.value) = 'string';

  perform pg_advisory_xact_lock(hashtextextended('muzmesh-public-calendar:' || p_id, 0));
  select revision into current_revision
    from public.calendar_public_post_edits where post_id = p_id order by sequence desc limit 1;
  if p_revision is distinct from current_revision then
    raise exception 'The post has changed. Reopen it before saving.' using errcode = '40001';
  end if;
  if p_id !~ '^public-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
     and not exists (
       select 1 from public.calendar_documents where collection = 'posts' and id = p_id and public_on_board
     ) then
    raise exception 'The public post does not exist.' using errcode = '22023';
  end if;

  insert into public.calendar_public_post_edits (post_id, data)
  values (p_id, jsonb_build_object(
    'title', coalesce(p_data ->> 'title', ''), 'date', post_date, 'time', post_time,
    'channel', p_data ->> 'channel', 'goal', p_data ->> 'goal', 'status', p_data ->> 'status',
    'pillar', coalesce(p_data ->> 'pillar', ''), 'template', p_data ->> 'template', 'fields', safe_fields,
    'caption', coalesce(p_data ->> 'caption', ''), 'alt', coalesce(p_data ->> 'alt', ''),
    'owner', coalesce(p_data ->> 'owner', '')
  ))
  returning revision into saved_revision;
  return saved_revision;
end;
$$;

revoke all on function public.read_editable_public_calendar() from public;
revoke all on function public.save_public_calendar_post(text, uuid, jsonb) from public;
grant execute on function public.read_editable_public_calendar() to anon, authenticated;
grant execute on function public.save_public_calendar_post(text, uuid, jsonb) to anon, authenticated;

commit;
