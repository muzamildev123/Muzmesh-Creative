# Outreach Inbox demo

[Open the Vercel demo](https://muzmesh-outreach-inbox-demo.vercel.app/).

A standalone browser app with fictional leads. Copy a draft, log an outreach action, then see the next lead. Logged demo actions persist in the browser by default. The app does not send email. In connected mode, Vercel persists the sample follow-up state in the dedicated Notion test page.

## Run locally

From this directory, run `python3 -m http.server 8080 --directory public` and open http://127.0.0.1:8080.

## Deploy

Use a separate Vercel project with `tools/outreach-inbox` as its root directory. The project uses the static `public/` directory and an optional server function. The same branch can be checked out and edited from Claude Code, Codex, or a normal editor.

## Optional Notion round trip

Use a dedicated test page named `MuzMesh Outreach Inbox · Demo` with three unchecked to-do blocks. Their exact labels are `northline`, `fern`, and `fieldwork`. Grant a test integration access to that page and use the Vercel server-side environment variables `OUTREACH_DEMO_NOTION_TOKEN` and `OUTREACH_DEMO_NOTION_PAGE_ID`. The function validates the page title and updates only the corresponding fictional checkbox. Use Vercel deployment protection if the demo should be limited to workspace members. Leave both variables unset for a public browser-only demo.

In the connected demo, log Northline, check the matching Notion to-do, then reload in another browser to verify the shared state. Reset shared state by unchecking the demo page's to-dos.

## Agent handoff

A handoff should include the branch, last tested commit, launch command, the expected behavior, and the next unfinished step. Any remaining deployment configuration belongs in the PR rather than the original chat.
