# MuzMesh Tools

The hub links to Goals & Tasks, Sales Prospects, Content Calendar, the Chat log and Sanity Studio. Goals & Tasks has Today, This week, Board and Goals views. Content Calendar has Month and List views, a daily schedule, a backlog, six post templates and PNG exports. Sales Prospects and Chat log are first-pass record views.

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

The public Tools Hub, calendar, Goals & Tasks, Sales Prospects and Chat log open without sign-in. Goals & Tasks, Sales Prospects and Chat Log are read-only. The calendar supports public edits. The Sales Prospects and Chat Log pages show an empty public view. The website card opens the public MuzMesh website.

Use Node 22 and configure `VITE_WORKSPACE_MODE=public`, `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` for the approved target. Use the browser publishable key for this build. Deploy `dist` to the dedicated Netlify project. Keep fictional data in previews.

The public app reads through `read_public_planning_board()` and `read_editable_public_calendar()`. The calendar copies its approved schedule fields from the private source. The underlying tables and the screenshot bucket retain their private policies. Public deployments never use a stored user session.

## Content Calendar

Open `/calendar/` directly or from the Tools Hub. The calendar uses the layout from the team's [Claude reference](https://claude.ai/artifact/YTfrz1fBQL7bbmr2Lt4B32). The public view shows dates, channels, post titles and stages, including title summaries for unscheduled ideas. The post editor saves changes for everyone through `save_public_calendar_post()` and keeps a revision history. The original draft captions, notes, screenshots and research stay in the private calendar. Newly saved captions and image text are visible from the public editor. In local demo mode, fictional posts can be edited, saved in the browser and exported as PNGs.

Generate restore SQL locally with `node scripts/calendar-import.mjs <backup-directory> <new-private-sql-file>`. Run it only against the approved calendar target and compare counts with the private backup. A repeat import preserves existing records with matching IDs. Approve a post's schedule fields for the public feed by setting `calendar_documents.public_on_board` for its row. New rows default to private. Keep restore SQL, records, screenshots and exports outside Git.
