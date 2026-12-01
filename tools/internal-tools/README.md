# MuzMesh Tools

The hub links to Goals & Tasks, Sales Prospects, Content Calendar, the Chat log and Sanity Studio. Goals & Tasks has Today, This week, Board and Goals views. Content Calendar has Month and List views, a daily schedule, a backlog, six post templates and PNG exports. Sales Prospects provides a private pipeline with cards, board, ratings and follow-ups. The chat log has a public placeholder.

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

## Public deployment

The public Tools Hub, calendar, Goals & Tasks and Chat log open without sign-in. Goals & Tasks and Chat log are read-only. The calendar supports public edits. Sales Prospects requires a Sales access code. The website card opens the public MuzMesh website.

### Netlify Git deploys

Once the Tools Hub source is on `main`, connect the existing `muzmesh-creative-tools` Netlify project to `muzamildev123/Muzmesh-Creative`. A GitHub repository administrator must grant the Netlify GitHub App access to this repository. In Netlify, use `main` as the production branch and `tools/internal-tools` as the base directory so Netlify installs and builds only the Tools Hub app. The checked-in configuration uses Node 22, runs the Brand v2 check, and publishes `dist`.

Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` for Production builds in Netlify before linking. Use the current project's browser publishable key. The production build command checks for both values before building. Deploy Previews and branch deploys use fictional data.

Verify a new production deployment points to the merged commit. Open the public Hub, Calendar, and Goals & Tasks after the deploy. If the first build fails, keep the existing published deploy in place. To roll back a successful build, republish the previous deploy from the Netlify Deploys page.

For a manual release, build with Node 22, `VITE_WORKSPACE_MODE=public` and the same two Supabase values. Include the response headers from `netlify.toml` as `dist/_headers` for the manual upload.

The public app reads through `read_public_planning_board()` and `read_editable_public_calendar()`. The calendar copies its approved schedule fields from the private source. The underlying tables and the screenshot bucket retain their private policies. Public Calendar and Goals & Tasks requests never use a stored user session.

## Brand guideline

The Hub’s Brand guideline link opens `/brand-guideline/`. Replace `public/brand-guideline/index.html` with the generated [Brand v2 guideline](https://github.com/muzamildev123/Muzmesh-Creative/blob/claude/project-thread-0a6298/docs/brand/brand-guidelines.html) when the studio publishes a new version. Keep the small-screen text wrapping rules when replacing the export. The guideline includes the original examples of what to avoid.

## Content Calendar

Open `/calendar/` directly or from the Tools Hub. The calendar uses the layout from the team's [Claude reference](https://claude.ai/artifact/YTfrz1fBQL7bbmr2Lt4B32). The public view shows dates, channels, post titles and stages, including title summaries for unscheduled ideas. The post editor saves changes for everyone through `save_public_calendar_post()` and keeps a revision history. The original draft captions, notes, screenshots and research stay in the private calendar. Newly saved captions and image text are visible from the public editor. In local demo mode, fictional posts can be edited, saved in the browser and exported as PNGs.

Generate restore SQL locally with `node scripts/calendar-import.mjs <backup-directory> <new-private-sql-file>`. Run it only against the approved calendar target and compare counts with the private backup. A repeat import preserves existing records with matching IDs. Approve a post's schedule fields for the public feed by setting `calendar_documents.public_on_board` for its row. New rows default to private. Keep restore SQL, records, screenshots and exports outside Git.

## Sales Prospects

Open `/sales/` from the Tools Hub. Production uses the existing Supabase workspace and one Sales-only sign-in account. The browser keeps its session in the current tab. Demo previews use fictional records and browser-local saves.

Apply `20261201000800_sales_prospects.sql` to the approved workspace after review. Provision the Sales account `sales-access@muzmesh.invalid` using Supabase Auth Admin, with a confirmed email, a unique high-entropy password and boolean `muzmesh_sales_access: true` in its app metadata. Keep the access code in the team’s private credentials store. The account needs no workspace membership grant. Rotate its password through Supabase Auth Admin when needed.

To restore prospect details from the verified Notion backup, run `python3 scripts/sales-import.py <backup-directory> <new-private-sql-file>`. The restore matches stable source IDs to existing prospects, aborts on mismatches, and leaves enriched records alone on repeats. Verify the restored counts, test anonymous denial and check the signed-in route after release. Keep the generated SQL and source exports outside Git.
