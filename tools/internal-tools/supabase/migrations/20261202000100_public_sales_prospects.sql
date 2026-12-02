begin;

-- Public callers use these functions. They have no grants on workspace_entries.
create function public.read_sales_prospects(p_offset integer)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_agg(to_jsonb(prospect) order by prospect.id), '[]'::jsonb)
  from (
    select id, title, status, due_on, updated_at, sales_details
    from public.workspace_entries
    where tool = 'sales' and kind = 'Prospect'
    order by id
    limit 200 offset greatest(p_offset, 0)
  ) as prospect;
$$;

create function public.save_sales_prospect(
  p_id uuid, p_revision timestamptz, p_title text, p_status text, p_due_on date, p_details jsonb
)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  saved public.workspace_entries;
begin
  if p_id is null and p_revision is null then
    insert into public.workspace_entries (tool, kind, title, status, due_on, sales_details)
    values ('sales', 'Prospect', p_title, p_status, p_due_on, p_details)
    returning * into saved;
  else
    update public.workspace_entries
    set title = p_title, status = p_status, due_on = p_due_on, sales_details = p_details
    where tool = 'sales' and kind = 'Prospect'
      and id = p_id and updated_at = p_revision
    returning * into saved;
  end if;

  if not found then
    return null;
  end if;

  return jsonb_build_object(
    'id', saved.id, 'title', saved.title, 'status', saved.status,
    'due_on', saved.due_on, 'updated_at', saved.updated_at, 'sales_details', saved.sales_details
  );
end;
$$;

create function public.delete_sales_prospect(p_id uuid, p_revision timestamptz)
returns boolean
language sql security definer set search_path = ''
as $$
  with deleted as (
    delete from public.workspace_entries
    where tool = 'sales' and kind = 'Prospect'
      and id = p_id and updated_at = p_revision
    returning 1
  )
  select exists (select 1 from deleted);
$$;

revoke all on function public.read_sales_prospects(integer) from public, anon, authenticated;
revoke all on function public.save_sales_prospect(uuid, timestamptz, text, text, date, jsonb) from public, anon, authenticated;
revoke all on function public.delete_sales_prospect(uuid, timestamptz) from public, anon, authenticated;
grant execute on function public.read_sales_prospects(integer) to anon;
grant execute on function public.save_sales_prospect(uuid, timestamptz, text, text, date, jsonb) to anon;
grant execute on function public.delete_sales_prospect(uuid, timestamptz) to anon;

commit;
