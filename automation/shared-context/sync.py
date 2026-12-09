#!/usr/bin/env python3
"""Keep every MuzMesh worktree on the same decisions.

Claude memory is stored per worktree path, so a decision saved in one worktree is
invisible in the others. This script publishes `docs/current-decisions.md` from
origin/main to one machine-level file that the global Claude and Codex instructions
read in every worktree, whatever branch it is on. It also writes a report of
worktrees that are behind main. It never edits a worktree, branch or memory.

Usage: sync.py [--repo PATH] [--quiet]
"""
import argparse, datetime, os, subprocess, sys, tempfile

HOME = os.path.expanduser("~")
OUT_DIR = os.path.join(HOME, ".muzmesh")
DECISIONS = os.path.join(OUT_DIR, "current-decisions.md")
REPORT = os.path.join(OUT_DIR, "worktree-status.md")
SOURCE = "docs/current-decisions.md"


def git(repo, *args):
    r = subprocess.run(["git", "-C", repo, *args], capture_output=True, text=True)
    return r.returncode, r.stdout.strip()


def write_atomic(path, text):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    fd, tmp = tempfile.mkstemp(dir=os.path.dirname(path))
    with os.fdopen(fd, "w") as f:
        f.write(text)
    os.replace(tmp, path)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--repo", default=os.path.join(OUT_DIR, "repo-path"))
    ap.add_argument("--quiet", action="store_true")
    a = ap.parse_args()
    repo = a.repo
    if os.path.isfile(repo):  # repo-path file holds the checkout path
        repo = open(repo).read().strip()
    if not os.path.isdir(repo):
        sys.exit(f"repo not found: {repo}")

    git(repo, "fetch", "origin", "--prune", "--quiet")
    now = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d %H:%M UTC")

    rc, text = git(repo, "show", f"origin/main:{SOURCE}")
    if rc == 0 and text:
        header = f"<!-- Synced from origin/main:{SOURCE} at {now}. Do not edit here; change it through a PR. -->\n"
        write_atomic(DECISIONS, header + text + "\n")
        status = "decisions updated from origin/main"
    else:
        status = f"{SOURCE} not on origin/main yet; kept existing file"

    main_sha = git(repo, "rev-parse", "--short", "origin/main")[1]
    rows = []
    rc, out = git(repo, "worktree", "list", "--porcelain")
    for block in out.split("\n\n"):
        d = dict(l.split(" ", 1) if " " in l else (l, "") for l in block.splitlines())
        path = d.get("worktree")
        if not path or not os.path.isdir(path):
            continue
        branch = d.get("branch", "(detached)").replace("refs/heads/", "")
        behind = git(path, "rev-list", "--count", "HEAD..origin/main")[1] or "?"
        dirty = "dirty" if git(path, "status", "--porcelain")[1] else "clean"
        rows.append((int(behind) if behind.isdigit() else -1, path, branch, behind, dirty))
    rows.sort(reverse=True)
    lines = [f"# Worktree status ({now})", "",
             f"origin/main is {main_sha}. Decisions: {status}.", "",
             "Behind main means the branch lacks newer docs and instructions. "
             "Decisions in `~/.muzmesh/current-decisions.md` apply regardless. "
             "To catch a branch up: `git merge origin/main` (or rebase) in that worktree, with its owner's OK.", "",
             "| Behind | State | Branch | Path |", "|---|---|---|---|"]
    lines += [f"| {b} | {s} | {br} | {p} |" for _, p, br, b, s in rows]
    write_atomic(REPORT, "\n".join(lines) + "\n")
    if not a.quiet:
        print(status)
        print(f"{sum(1 for r in rows if r[0] > 0)} of {len(rows)} worktrees behind main; see {REPORT}")


if __name__ == "__main__":
    main()
