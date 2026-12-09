import argparse
import json
import os
import subprocess
import sys
from datetime import datetime

ORCA = "/Applications/Orca.app/Contents/Resources/bin/orca"
REPO_ID = "bc93c796-6a6c-4af3-89ac-2bf47c54739e"
REMOTE = "https://github.com/muzamildev123/Muzmesh-Creative.git"
DEPLOYMENT_REFS = {"refs/heads/main", "refs/heads/staging"}
# Backups go to refs/backup/<branch>, never refs/heads/*: a backup must not create
# GitHub branches, pull-request prompts or Vercel preview builds.
BACKUP_PREFIX = "refs/backup/"
ENV = {**os.environ, "GIT_TERMINAL_PROMPT": "0"}
ENV["PATH"] = "/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin"


def run(*args, timeout=20):
    return subprocess.run(
        args, env=ENV, check=True, capture_output=True, text=True, timeout=timeout
    ).stdout.rstrip("\n")


def sync(dry_run):
    response = json.loads(run(
        ORCA, "worktree", "list", "--environment", "local",
        "--repo", f"id:{REPO_ID}", "--limit", "10000", "--json"
    ))
    if not response.get("ok"):
        raise ValueError(f"Orca worktree lookup failed: {response.get('error')}")
    result = response["result"]
    if result.get("truncated"):
        raise ValueError("Orca returned an incomplete worktree list")

    refs = {}
    protected_refs = set(DEPLOYMENT_REFS)
    for line in run("git", "ls-remote", "--symref", REMOTE, "HEAD", "refs/heads/main", "refs/heads/staging", BACKUP_PREFIX + "*").splitlines():
        value, ref = line.split("\t", 1)
        if ref == "HEAD" and value.startswith("ref: refs/heads/"):
            protected_refs.add(value.removeprefix("ref: "))
        elif ref.startswith(BACKUP_PREFIX):
            refs[ref] = value

    checked = 0
    failures = 0
    for worktree in result["worktrees"]:
        if worktree.get("hostId") != "local" or worktree.get("isBare"):
            continue
        path = worktree["path"]
        name = worktree["displayName"]
        git = ("git", "-C", path)
        try:
            ref = run(*git, "rev-parse", "--symbolic-full-name", "HEAD")
            if not ref.startswith("refs/heads/"):
                print(f"{name}: skipped detached HEAD")
                continue
            if run(*git, "remote", "get-url", "--push", "--all", "origin") != REMOTE:
                raise ValueError("origin push URL differs from the project repository")
            sha = run(*git, "rev-parse", "--verify", f"{ref}^{{commit}}")
            checked += 1
            if ref in protected_refs:
                print(f"{name}: skipped deployment branch {ref}")
                continue
            backup_ref = BACKUP_PREFIX + ref.removeprefix("refs/heads/")
            if refs.get(backup_ref) == sha:
                if dry_run:
                    print(f"{name}: {backup_ref} already current")
                continue

            push_options = ["--dry-run"] if dry_run else []
            output = run(
                *git, "-c", "push.followTags=false", "-c", "push.recurseSubmodules=no",
                "push", "--porcelain", *push_options, "origin", f"+{sha}:{backup_ref}",
                timeout=35
            )
            print(f"{name}: {output}")
            if not dry_run:
                refs[backup_ref] = sha
        except (OSError, subprocess.SubprocessError, ValueError) as error:
            failures += 1
            print(f"{name}: {getattr(error, 'stderr', None) or error}", file=sys.stderr)
    print(f"Checked {checked} worktree branches, {failures} failed", flush=True)
    return int(failures > 0)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()
    print(datetime.now().astimezone().isoformat(timespec="seconds"), flush=True)
    try:
        sys.exit(sync(args.dry_run))
    except (OSError, subprocess.SubprocessError, ValueError, KeyError) as error:
        print(getattr(error, "stderr", None) or error, file=sys.stderr)
        sys.exit(1)
