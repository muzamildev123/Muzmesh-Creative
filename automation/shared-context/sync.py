#!/usr/bin/env python3
"""Keep every MuzMesh worktree on the same decisions and tell you who is behind.

Claude memory is stored per worktree path, so a decision saved in one worktree is
invisible in the others. This script:

1. Publishes `docs/current-decisions.md` from origin/main to ~/.muzmesh/current-decisions.md,
   which the global Claude and Codex instructions read in every worktree.
2. Writes ~/.muzmesh/worktree-status.md (who is behind main) and puts a one-line badge on
   each Orca worktree ("behind main: N" or "up to date") through `orca worktree set --comment`.
   The badge is the first line of the comment; anything else in the comment is kept.
3. With --apply, merges origin/main into worktrees that are safe to update (see SAFE below).

Runs without --apply never modify a worktree, branch or memory. The scheduled Orca automation uses --apply.

SAFE to merge with --apply: a branch (not detached), not release/*, no tracked or untracked
changes, no merge conflict, and no Orca activity in the last 10 minutes. The `main` worktree is
fast-forwarded only. Nothing is ever pushed, forced, stashed or deleted.

Usage: sync.py [--repo PATH] [--apply] [--dry-run] [--no-badge] [--quiet]
"""
import argparse, datetime, fcntl, json, os, re, shutil, subprocess, sys, tempfile, time

HOME = os.path.expanduser("~")
OUT_DIR = os.path.join(HOME, ".muzmesh")
DECISIONS = os.path.join(OUT_DIR, "current-decisions.md")
REPORT = os.path.join(OUT_DIR, "worktree-status.md")
# Git worktrees that are allowed without being Orca-managed (matched by folder name).
ALLOWED_EXTRA = {"Muzmesh-staging-review"}
LOG = os.path.join(OUT_DIR, "sync.log")
LOCK = os.path.join(OUT_DIR, "sync.lock")
SOURCE = "docs/current-decisions.md"
QUIET_MINUTES = 10
BADGE = re.compile(r"^\[sync\][^\n]*(\n|$)")


def run(cmd, cwd=None):
    r = subprocess.run(cmd, cwd=cwd, capture_output=True, text=True)
    return r.returncode, r.stdout.strip()


def git(repo, *args):
    return run(["git", "-C", repo, *args])


def write_atomic(path, text):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    fd, tmp = tempfile.mkstemp(dir=os.path.dirname(path))
    with os.fdopen(fd, "w") as f:
        f.write(text)
    os.replace(tmp, path)


def log(line):
    os.makedirs(OUT_DIR, exist_ok=True)
    with open(LOG, "a") as f:
        f.write(f"{datetime.datetime.now().isoformat(timespec='seconds')} {line}\n")


def find_orca():
    for c in (shutil.which("orca"), "/Applications/Orca.app/Contents/Resources/bin/orca"):
        if c and os.path.exists(c):
            return c
    return None


def orca_worktrees(orca):
    """Map worktree path -> Orca record. Empty if Orca is not running."""
    if not orca:
        return {}
    rc, out = run([orca, "worktree", "list", "--json"])
    if rc != 0:
        return {}
    try:
        data = json.loads(out)["result"]
        items = data.get("worktrees", data) if isinstance(data, dict) else data
        return {w["path"]: w for w in items if w.get("path")}
    except (ValueError, KeyError, TypeError):
        return {}


def badge_text(behind, merged=None):
    if merged:
        return f"[sync] merged main {datetime.datetime.now().strftime('%d %b %H:%M')}"
    if behind == 0:
        return "[sync] up to date with main"
    return f"[sync] behind main: {behind}"


def set_badge(orca, path, record, text, dry):
    old = record.get("comment") or ""
    rest = BADGE.sub("", old, count=1)
    new = text + ("\n" + rest if rest else "")
    if new == old:
        return False
    if dry:
        return True
    rc, _ = run([orca, "worktree", "set", "--worktree", f"path:{path}", "--comment", new])
    return rc == 0


def worktrees(repo):
    rc, out = git(repo, "worktree", "list", "--porcelain")
    rows = []
    for block in out.split("\n\n"):
        d = dict(l.split(" ", 1) if " " in l else (l, "") for l in block.splitlines())
        path = d.get("worktree")
        if path and os.path.isdir(path):
            rows.append((path, d.get("branch", "").replace("refs/heads/", "") or None))
    return rows


def can_apply(path, branch, orec):
    """Return (ok, reason)."""
    if not branch:
        return False, "detached HEAD"
    if branch.startswith("release/"):
        return False, "release branch"
    if git(path, "status", "--porcelain")[1]:
        return False, "uncommitted or untracked files"
    if orec and orec.get("lastActivityAt"):
        age = (time.time() * 1000 - orec["lastActivityAt"]) / 60000
        if age < QUIET_MINUTES:
            return False, f"active {int(age)} min ago"
    if branch != "main" and git(path, "merge-tree", "--write-tree", "HEAD", "origin/main")[0] != 0:
        return False, "merge would conflict"
    return True, ""


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--repo", default=os.path.join(OUT_DIR, "repo-path"))
    ap.add_argument("--apply", action="store_true", help="merge origin/main into safe worktrees")
    ap.add_argument("--dry-run", action="store_true", help="show what --apply and badges would do")
    ap.add_argument("--no-badge", action="store_true")
    ap.add_argument("--quiet", action="store_true")
    a = ap.parse_args()
    repo = a.repo
    if os.path.isfile(repo):
        repo = open(repo).read().strip()
    if not os.path.isdir(repo):
        sys.exit(f"repo not found: {repo}")

    os.makedirs(OUT_DIR, exist_ok=True)
    lock = open(LOCK, "w")
    try:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except OSError:
        sys.exit("another sync is running")

    git(repo, "fetch", "origin", "--prune", "--quiet")
    now = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d %H:%M UTC")

    rc, text = git(repo, "show", f"origin/main:{SOURCE}")
    if rc == 0 and text:
        header = f"<!-- Synced from origin/main:{SOURCE} at {now}. Do not edit here; change it through a PR. -->\n"
        write_atomic(DECISIONS, header + text + "\n")
        status = "decisions updated from origin/main"
    else:
        status = f"{SOURCE} not on origin/main yet; kept existing file"

    orca = find_orca()
    orecs = orca_worktrees(orca)
    actions, rows, extras = [], [], []
    for path, branch in worktrees(repo):
        if orecs and path not in orecs:
            if os.path.basename(path) not in ALLOWED_EXTRA and path != repo:
                extras.append((path, branch or "(detached)"))
            continue  # plain Git worktree that Orca does not manage
        behind_s = git(path, "rev-list", "--count", "HEAD..origin/main")[1]
        behind = int(behind_s) if behind_s.isdigit() else -1
        dirty = bool(git(path, "status", "--porcelain")[1])
        merged = False
        note = ""
        if a.apply and behind > 0:
            ok, why = can_apply(path, branch, orecs.get(path))
            if not ok:
                note = f"skipped: {why}"
            elif a.dry_run:
                note = "would merge" if branch != "main" else "would fast-forward"
            else:
                args = ["merge", "--ff-only", "origin/main"] if branch == "main" else ["merge", "--no-edit", "origin/main"]
                rc, out = git(path, *args)
                if rc == 0:
                    merged, note = True, "merged"
                    behind = int(git(path, "rev-list", "--count", "HEAD..origin/main")[1] or 0)
                    actions.append(f"merged origin/main into {branch} ({path})")
                else:
                    git(path, "merge", "--abort")
                    note = "merge failed; aborted"
                    actions.append(f"FAILED merging origin/main into {branch} ({path}): {out[:120]}")
        rows.append((behind, path, branch or "(detached)", "dirty" if dirty else "clean", note))
        rec = orecs.get(path)
        if orca and rec and not a.no_badge and behind >= 0:
            set_badge(orca, path, rec, badge_text(behind, merged), a.dry_run)
    rows.sort(key=lambda r: -r[0])

    main_sha = git(repo, "rev-parse", "--short", "origin/main")[1]
    lines = [f"# Worktree status ({now})", "",
             f"origin/main is {main_sha}. Decisions: {status}.", "",
             "Behind main means the branch lacks newer docs and instructions. Decisions in "
             "`~/.muzmesh/current-decisions.md` apply regardless. Catch up safe worktrees with "
             "`python3 ~/.muzmesh/sync.py --apply` (add `--dry-run` to preview).", "",
             "| Behind | State | Branch | Note | Path |", "|---|---|---|---|---|"]
    lines += [f"| {b} | {s} | {br} | {n} | {p} |" for b, p, br, s, n in rows]
    if extras:
        lines += ["", "## Unexpected worktrees", "",
                  "These Git worktrees are not in the Orca sidebar and are not on the allowed list. "
                  "The worktree set is fixed: remove them (`git worktree remove <path>`) or ask before adding any.", ""]
        lines += [f"- {br}: {p}" for p, br in extras]
    write_atomic(REPORT, "\n".join(lines) + "\n")
    for line in actions:
        log(line)
    if not a.quiet:
        behind_n = sum(1 for r in rows if r[0] > 0)
        print(status)
        print(f"{behind_n} of {len(rows)} worktrees behind main; see {REPORT}")
        if a.apply:
            for b, p, br, s, n in rows:
                if n:
                    print(f"  {n:34} {br}")
        for p, br in extras:
            print(f"WARNING: unexpected worktree {br} at {p}")
        if not orecs and not a.no_badge:
            print("note: Orca not reachable; sidebar badges skipped")


if __name__ == "__main__":
    main()
