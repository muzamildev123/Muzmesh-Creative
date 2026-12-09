#!/usr/bin/env python3
"""Record newly merged GitHub PRs in the private MuzMesh context log."""
import datetime as dt
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile

REPO = 'muzamildev123/Muzmesh-Creative'
ROOT = Path.home() / 'Library/Application Support/MuzMesh/context-sync'
CONTEXT = Path.home() / 'Library/Application Support/MuzMesh/supabase-context/context'
STATE = ROOT / 'state.json'


def run(args):
    return subprocess.run(args, check=True, capture_output=True, text=True, timeout=120).stdout


def save_state(data):
    ROOT.mkdir(mode=0o700, parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(mode='w', dir=ROOT, delete=False) as f:
        json.dump(data, f)
        name = f.name
    os.replace(name, STATE)


def main():
    ROOT.mkdir(mode=0o700, parents=True, exist_ok=True)
    # Prevent overlapping scheduled runs, released automatically on process exit.
    import fcntl
    with open(ROOT / 'sync.lock', 'w') as lock:
        try:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            return
        now = dt.datetime.now(dt.timezone.utc)
        if not STATE.exists():
            save_state({'since': (now - dt.timedelta(days=1)).isoformat()})
        since = dt.datetime.fromisoformat(json.loads(STATE.read_text())['since'])
        query = f'repo:{REPO} is:pr is:merged base:main merged:>={since.date().isoformat()}'
        raw = run(['gh', 'api', '--paginate', '-X', 'GET', 'search/issues', '-f', f'q={query}', '-f', 'per_page=100', '--jq', '.items[] | {number,title,html_url}'])
        for line in raw.splitlines():
            item = json.loads(line)
            pr = json.loads(run(['gh', 'api', f'repos/{REPO}/pulls/{item["number"]}']))
            merged = dt.datetime.fromisoformat(pr['merged_at'].replace('Z', '+00:00'))
            if merged < since:
                continue
            task = f'github-pr-{item["number"]}'
            existing = json.loads(run([str(CONTEXT), 'read', 'task', task]))
            if existing:
                continue
            run([str(CONTEXT), 'log', '--task', task, 'GitHub sync', 'Pull request merged',
                 f'PR #{item["number"]}: {item["title"]}. {item["html_url"]} Merged into main at {pr["merged_at"]}.',
                 'Check GitHub and the deployment provider for current status; this record does not verify deployment or capture private decisions.'])
        # Retain overlap to tolerate delays; per-PR scoped reads prevent duplicates.
        save_state({'since': (now - dt.timedelta(days=1)).isoformat()})
        print('GitHub merge context sync completed')


if __name__ == '__main__':
    try:
        main()
    except (OSError, ValueError, KeyError, subprocess.SubprocessError) as exc:
        print(f'GitHub merge context sync failed: {type(exc).__name__}', file=sys.stderr)
        sys.exit(1)
