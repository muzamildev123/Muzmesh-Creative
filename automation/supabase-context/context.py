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
    return json.loads(result.stdout)["rows"]


def append(harness, topic, bullets):
    title = f"{harness.strip()} · {topic.strip()}"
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
    entry = base64.b64encode(json.dumps({"title": title, "notes": notes}).encode()).decode()
    return query(f"""
        insert into public.workspace_entries (tool, kind, title, status, notes)
        select 'log', 'Handoff', record->>'title', 'Recorded', record->>'notes'
        from (select convert_from(decode('{entry}', 'base64'), 'UTF8')::jsonb as record) payload
        returning id, created_at
    """, write=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)
    read = commands.add_parser("read")
    read.add_argument("source", nargs="?", default="recent", choices=QUERIES)
    log = commands.add_parser("log")
    log.add_argument("harness")
    log.add_argument("topic")
    log.add_argument("bullets", nargs="+")
    args = parser.parse_args()
    try:
        if args.command == "read":
            rows = query(QUERIES[args.source])
        else:
            rows = append(args.harness, args.topic, args.bullets)
        print(json.dumps(rows, ensure_ascii=False, indent=2))
    except (OSError, subprocess.TimeoutExpired, RuntimeError, ValueError, KeyError) as error:
        print(str(error), file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
