# GitHub merge context sync

`sync.py` records pull requests merged to `main` in the private Supabase context using the existing Mac context launcher and authenticated GitHub CLI. It checks the last day on first run and retains a one-day overlap on later runs. Each PR gets its own `github-pr-<number>` context reference, checked before writing. It records public PR metadata only; it does not capture conversations, decisions, unmerged work, direct commits, deployment success, or work outside GitHub. Agents must still write task-specific handoffs.

Requires Python 3, `gh` authenticated for the repository, and the configured Supabase context launcher. Run `python3 automation/context-sync/sync.py`; a scheduler may invoke it periodically. Failures leave the prior checkpoint intact and return nonzero. State and lock files live in `~/Library/Application Support/MuzMesh/context-sync/`.

The one-day overlap handles temporary outages shorter than a day after the last successful run. A longer outage is retried from the last successful checkpoint, although GitHub search result limits apply. Confirm operation and authentication after switching machines or accounts. Never put secrets, raw transcripts, or private records in PR titles.
