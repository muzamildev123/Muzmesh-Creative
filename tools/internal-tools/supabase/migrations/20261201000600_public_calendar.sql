begin;

alter table public.calendar_documents add column public_on_board boolean not null default false;

create function public.read_public_calendar()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'collection', doc.collection,
    'id', doc.id,
    'data', case
      when doc.collection = 'posts' then jsonb_strip_nulls(jsonb_build_object(
        'title', doc.data ->> 'title',
        'date', doc.data ->> 'date',
        'time', doc.data ->> 'time',
        'channel', doc.data ->> 'channel',
        'goal', doc.data ->> 'goal',
        'status', doc.data ->> 'status',
        'pillar', doc.data ->> 'pillar',
        'template', doc.data ->> 'template'
      ))
      when doc.id = 'cadence' then jsonb_build_object('days', doc.data -> 'days')
      when doc.id = 'schedule' then jsonb_build_object('slots', coalesce((
        select jsonb_agg(jsonb_build_object(
          'time', slot.value ->> 'time',
          'channel', slot.value ->> 'channel',
          'goal', slot.value ->> 'goal'
        ) order by slot.position)
        from jsonb_array_elements(case when jsonb_typeof(doc.data -> 'slots') = 'array'
          then doc.data -> 'slots' else '[]'::jsonb end) with ordinality as slot(value, position)
      ), '[]'::jsonb))
    end
  ) order by doc.collection, doc.id), '[]'::jsonb)
  from public.calendar_documents as doc
  where (doc.collection = 'posts' and doc.public_on_board)
     or (doc.collection = 'settings' and doc.id in ('cadence', 'schedule'));
$$;

revoke all on function public.read_public_calendar() from public;
grant execute on function public.read_public_calendar() to anon, authenticated;

commit;
