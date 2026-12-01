begin;

alter table public.workspace_entries
  add column sales_details jsonb not null default '{}'::jsonb,
  add constraint workspace_sales_details check (
    jsonb_typeof(sales_details) = 'object'
    and octet_length(sales_details::text) <= 131072
    and (tool = 'sales' or sales_details = '{}'::jsonb)
  ),
  drop constraint workspace_entry_kind_and_status,
  add constraint workspace_entry_kind_and_status check (
    (tool = 'work' and kind in ('Goal', 'Milestone', 'Task') and status in ('Planned', 'In progress', 'Blocked', 'Done'))
    or (tool = 'sales' and kind = 'Prospect' and status in ('To contact', 'Contacted', 'Replied', 'Call booked', 'Proposal sent', 'Won', 'Closed'))
    or (tool = 'calendar' and kind = 'Post' and status in ('Idea', 'Drafting', 'Ready', 'Published'))
    or (tool = 'log' and kind in ('Decision', 'Handoff') and status = 'Recorded' and due_on is null)
  );

-- Existing members retain their workspace grants. The Sales sign-in is scoped to Sales rows.
grant insert (sales_details), update (sales_details), delete on public.workspace_entries to authenticated;

create policy "Sales account reads prospects"
on public.workspace_entries for select to authenticated
using (tool = 'sales' and (select auth.jwt()->'app_metadata'->>'muzmesh_sales_access') = 'true');

create policy "Sales account creates prospects"
on public.workspace_entries for insert to authenticated
with check (tool = 'sales' and (select auth.jwt()->'app_metadata'->>'muzmesh_sales_access') = 'true');

create policy "Sales account edits prospects"
on public.workspace_entries for update to authenticated
using (tool = 'sales' and (select auth.jwt()->'app_metadata'->>'muzmesh_sales_access') = 'true')
with check (tool = 'sales' and (select auth.jwt()->'app_metadata'->>'muzmesh_sales_access') = 'true');

create policy "Sales editors delete prospects"
on public.workspace_entries for delete to authenticated
using (
  tool = 'sales'
  and (
    (select auth.jwt()->'app_metadata'->>'muzmesh_sales_access') = 'true'
    or exists (select 1 from public.workspace_members where user_id = (select auth.uid()))
  )
);

commit;
