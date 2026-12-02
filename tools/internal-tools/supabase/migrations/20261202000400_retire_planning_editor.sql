begin;

delete from public.planning_task_editors as editor
using auth.users as account
where editor.user_id = account.id
  and lower(account.email) = 'planning-editor@auth.muzmeshcreative.com';

commit;
