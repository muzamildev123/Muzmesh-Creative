#!/usr/bin/env python3
"""Read MuzMesh project context and append handoffs through an authenticated Supabase CLI."""

import argparse
import base64
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile


PROJECT = "dtiyedkpbjqbdpntithx"
LOG_QUERY = """select title, kind, notes, created_at from public.workspace_entries
where tool = 'log' order by created_at desc, id desc"""
QUERIES = {
    "recent": LOG_QUERY + " limit 12",
    "all": LOG_QUERY,
    "planning": "select revision, data from public.planning_workspace where id = 1",
    "sales": """select id, title, status, owner, due_on, notes from public.workspace_entries
where tool = 'sales' order by title, id""",
    "calendar": """select collection, id, data from public.calendar_documents
order by collection, id""",
}
TASK_REFERENCE = re.compile(r"[a-z0-9][a-z0-9._/-]{0,119}")


def task_context(reference):
    if not reference.strip() or len(reference) > 240:
        raise ValueError("Provide a task ID, task slug, or exact legacy handoff title (up to 240 characters).")
    encoded_reference = base64.b64encode(reference.encode()).decode()
    return query(f"""
        with requested as (
            select convert_from(decode('{encoded_reference}', 'base64'), 'UTF8') as ref
        ),
        task as (
            select item
            from public.planning_workspace
            cross join requested
            cross join lateral jsonb_array_elements(data->'tasks') as tasks(item)
            where planning_workspace.id = 1 and item->>'id' = ref
            limit 1
        ),
        latest as (
            select distinct on (kind) title, kind, notes, created_at
            from public.workspace_entries
            cross join requested
            where tool = 'log' and kind in ('Handoff', 'Decision')
                and (title = ref or right(title, length(ref) + 8) = ' [task:' || ref || ']')
            order by kind, created_at desc, id desc
        )
        select
            (select item from task) as task,
            (select row_to_json(latest) from latest where kind = 'Handoff') as handoff,
            (select row_to_json(latest) from latest where kind = 'Decision') as decision
        where exists (select 1 from task) or exists (select 1 from latest)
    """)


def query(sql, *, write=False):
    cli = os.environ.get("MUZMESH_SUPABASE_CLI", "supabase")
    with tempfile.TemporaryDirectory(prefix="muzmesh-context-") as folder:
        args = [
            cli, "--workdir", folder, "db", "query", f"--remote={PROJECT}",
            "--output-format", "json",
        ]
        if write:
            statement = Path(folder) / "append.sql"
            statement.write_text(sql, encoding="utf-8")
            args.extend(["--yes", "--file", str(statement)])
        else:
            args.extend(["--read-only", sql])
        result = subprocess.run(
            args, capture_output=True, text=True, timeout=45,
        )
    if result.returncode:
        raise RuntimeError("Supabase query failed. Check CLI authentication and access to the MuzMesh project.")
    payload = json.loads(result.stdout)
    return payload if isinstance(payload, list) else payload["rows"]


def append(harness, topic, bullets, *, task=None, kind="Handoff"):
    title = f"{harness.strip()} · {topic.strip()}"
    if task is not None:
        if not TASK_REFERENCE.fullmatch(task):
            raise ValueError("Use a task ID or slug of up to 120 lowercase letters, digits, dots, underscores, slashes, or hyphens.")
        title += f" [task:{task}]"
    notes = "\n".join(f"- {bullet.strip()}" for bullet in bullets)
    if not harness.strip() or not topic.strip() or not all(b.strip() for b in bullets):
        raise ValueError("Provide a harness name, topic, and nonempty bullets.")
    if len(title) > 240 or len(notes) > 16000:
        raise ValueError("Shorten the title or notes.")
    secret_pattern = (
        r"\b(?:sk[-_]|rk[-_]|gh[pousr]_|github_pat_|xox[abpr]-|ntn_|sb_secret_|AKIA)[\w-]{12,}"
        r"|\beyJ[\w-]+\.[\w-]+\.[\w-]+"
        r"|(?i:[?&](?:token|key|secret|password|code)=)[^&#\s)]+"
    )
    if re.search(secret_pattern, title + "\n" + notes):
        raise ValueError("Remove the credential or signed link before saving.")
    entry = base64.b64encode(json.dumps({"title": title, "notes": notes, "kind": kind}).encode()).decode()
    return query(f"""
        insert into public.workspace_entries (tool, kind, title, status, notes)
        select 'log', record->>'kind', record->>'title', 'Recorded', record->>'notes'
        from (select convert_from(decode('{entry}', 'base64'), 'UTF8')::jsonb as record) payload
        returning id, created_at
    """, write=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)
    read = commands.add_parser("read")
    read.add_argument("source", nargs="?", default="recent", choices=(*QUERIES, "task"))
    read.add_argument("reference", nargs="?", help="Task ID, slug, or exact legacy handoff title")
    log = commands.add_parser("log")
    log.add_argument("--task", help="Planning task ID or stable task slug")
    log.add_argument("--kind", choices=("Handoff", "Decision"), default="Handoff")
    log.add_argument("harness")
    log.add_argument("topic")
    log.add_argument("bullets", nargs="+")
    args = parser.parse_args()
    if args.command == "read" and (args.source == "task") != (args.reference is not None):
        read.error("Provide a reference with 'read task' only.")
    try:
        if args.command == "read":
            rows = task_context(args.reference) if args.source == "task" else query(QUERIES[args.source])
        else:
            rows = append(args.harness, args.topic, args.bullets, task=args.task, kind=args.kind)
        print(json.dumps(rows, ensure_ascii=False, indent=2))
    except (OSError, subprocess.TimeoutExpired, RuntimeError, ValueError, KeyError) as error:
        print(str(error), file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
