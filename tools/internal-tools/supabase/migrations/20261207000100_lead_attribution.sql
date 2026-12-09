begin;
alter table public.website_leads
  alter column company drop not null,
  add column attribution jsonb,
  add column form text check (form in ('contact','launch-brief','booking')),
  add column qualified_at timestamptz,
  add column qualified_by uuid;

create function public.qualify_website_lead(lead_id uuid) returns timestamptz
language plpgsql security definer set search_path = '' as $$
declare result timestamptz;
begin
  if not exists (select 1 from public.workspace_members where user_id = auth.uid()) then
    raise exception 'Workspace membership required' using errcode = '42501';
  end if;
  update public.website_leads set qualified_at = now(), qualified_by = auth.uid()
    where id = lead_id and qualified_at is null;
  select qualified_at into strict result from public.website_leads where id = lead_id;
  return result;
end;
$$;
revoke all on function public.qualify_website_lead(uuid) from public, anon;
grant execute on function public.qualify_website_lead(uuid) to authenticated;
create view public.website_campaign_leads with (security_invoker = true) as
select coalesce(attribution->'first'->>'source', attribution->'first'->>'referrer',
                case when attribution->'first'->>'landing' is not null then '(direct)' else '(unknown)' end) as source,
       attribution->'first'->>'campaign' as campaign,
       count(*) as leads, count(qualified_at) as qualified_leads
from public.website_leads
group by 1, 2;
revoke all on public.website_campaign_leads from public, anon;
grant select on public.website_campaign_leads to authenticated;
commit;
