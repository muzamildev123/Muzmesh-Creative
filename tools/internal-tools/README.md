# MuzMesh Tools

The first pass at a shared studio workspace. The hub links to Goals & Tasks, Sales Prospects, Content Calendar, the Chat log and Sanity Studio. Goals & Tasks has Today, This week, Board and Goals views, with linked milestones, daily goals, multiple owners, a task details panel and recoverable deletion. The other modules remain first-pass record views.

## Local review

Use Node 22 and run:

```sh
cd tools/internal-tools
npm ci
npm run dev
VITE_WORKSPACE_MODE=demo npm run build
npm run check:brand
```

Local development defaults to fictional demo data. Demo edits stay in the current browser. The production build requires an explicit workspace mode.

## GitHub and previews

The source lives under `tools/internal-tools` in the public Muzmesh-Creative repository. Commit source and fictional fixtures only. Keep exports, real team records, team codes and credentials outside Git.

The [live Tools Hub](https://muzmesh-creative-tools.netlify.app/) is hosted by the dedicated Netlify project. GitHub checks build a fictional demo. For a hosted review, set `tools/internal-tools` as the app root, use `dist` as the output directory and set `VITE_WORKSPACE_MODE=demo`. Test shared writes against an isolated Supabase project with fictional rows.

## Netlify team deployment

Build with the private local team configuration using `npm run build -- --mode team`. Verify the build and deploy the generated `dist` directory only with `netlify deploy --no-build --dir dist --site <project-id> --prod`. Use the dedicated Netlify project. For a Git-connected deployment, set the three `VITE_` variables on the production deploy context and use fictional data for previews. The project configuration preserves the security and indexing headers.

Set the dedicated Supabase Auth Site URL to the production HTTPS origin and allow the exact callback URL with a trailing slash. Use a custom SMTP sender for team magic links and verify delivery in the browser that requested the link.

When public planning is approved, apply the public board migration and set `VITE_PUBLIC_TASKS=true` for the team build. The public board reads live goals, tasks, milestone relationships, and owner initials through the scoped read-only function. To disable public access immediately, revoke execute on `public.read_public_planning_board()` and `public.read_public_tasks()` from `anon, authenticated`, then deploy a build with the flag unset.

For a team edit code, use the task editors migration and set `VITE_TASK_EDITOR_EMAIL` to the dedicated Supabase Auth account identifier. Store the password outside the build. Only add this account to `public.planning_task_editors`. Removing its grant immediately blocks edits from all of its sessions.

## Supabase team access

1. In the dedicated non-production Supabase project, apply the migrations in `supabase/migrations` in filename order. Review app roles and policies before applying migrations to any live project.
2. Configure Supabase Auth with the preview origin and allow its exact callback URL ending in `/`. Magic links use PKCE, so open them in the browser that requested them. Configure email delivery for the authorized test users.
3. Create or invite each authorized user in Supabase Auth. An administrator adds the user’s Auth UUID to `public.workspace_members` in the dashboard or a privileged SQL session. A browser user can read only their own membership and cannot grant membership. Confirm that an authenticated test account without membership sees zero records and cannot write.
4. Test creating and editing a fictional record as an authorized member. Verify readback within Supabase and from a fresh signed-in browser. The app uses row-level security. Goals & Tasks uses a revision check so changes to a dated plan, milestones and related records can be saved together. The other views check matching update timestamps. Anonymous requests have no table access.
5. Team mode and the dedicated live Supabase target require a separate release decision. Review data mapping, stage an idempotent import, and compare counts, relationships, notes and calendar assets against the local exports before any cutover. Backups stay on the private machine.

## Goals & Tasks

Open `/goals/` directly or use its Tools Hub card. The layout and interaction code come from the team’s Goals & Tasks artifact. A local demo uses date-relative fictional records and browser storage. Team mode reads the planning workspace through Supabase Auth and member-only row policies.

Start an isolated team review with an empty planning workspace. Add the authorized team members to the private `people` map in the planning data before testing owner assignment. Keys are lowercase 32-character hexadecimal IDs without dashes. Display names are labels. The membership table remains the source of access control. A database administrator editing the initial roster must increment the planning revision by one in the same update.

The planning workspace stores Goals, Tasks, Milestones and Trash together so related changes can be committed as one revision. Migrated task notes can include Markdown and an optional source link. Current notes are read-only, as in the artifact. The Notion export and previous generic demo records are separate from this workspace until an import is reviewed.

The Brand v2 files are copied from the canonical brand branch at commit `5b2c61b`. Run the checker against changed frontend files and review the longest select option at desktop and 360px widths.
