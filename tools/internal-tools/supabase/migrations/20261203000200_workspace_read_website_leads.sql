begin;

grant select on public.website_leads to authenticated;

create policy "Workspace members read website submissions"
on public.website_leads for select to authenticated
using (exists (
  select 1 from public.workspace_members
  where user_id = (select auth.uid())
));

create index website_leads_received_order
on public.website_leads (created_at desc, id desc);

commit;
