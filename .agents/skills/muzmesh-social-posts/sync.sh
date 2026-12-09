#!/usr/bin/env bash
# Sync the muzmesh-social-posts skill between a Muzmesh-Creative checkout and this machine.
#
#   sync.sh install <repo-checkout>   repo copy -> ~/.agents/skills (and link it for Claude Code and Codex)
#   sync.sh publish <repo-checkout>   ~/.agents/skills copy -> repo (then commit, push and open a PR yourself)
#
# install refuses to replace a newer installed version unless FORCE=1.
set -euo pipefail

NAME="muzmesh-social-posts"
HOME_DIR="$HOME/.agents/skills/$NAME"
mode="${1:-}"
repo="${2:-}"

if [[ -z "$mode" || -z "$repo" ]]; then
  echo "usage: sync.sh install|publish <path to a Muzmesh-Creative checkout>" >&2
  exit 1
fi
repo="$(cd "$repo" && git rev-parse --show-toplevel)"
REPO_DIR="$repo/.agents/skills/$NAME"

version_of() {
  # Prints the version number from the "Version x.y" line, or 0.
  local v
  v="$(grep -m1 -oE '^Version [0-9]+(\.[0-9]+)*' "$1/SKILL.md" 2>/dev/null | cut -d' ' -f2 || true)"
  echo "${v:-0}"
}

newer() { # true if $1 > $2
  [[ "$1" != "$2" && "$(printf '%s\n%s\n' "$1" "$2" | sort -V | tail -1)" == "$1" ]]
}

link_for_agents() {
  mkdir -p "$HOME/.claude/skills"
  ln -sfn "../../.agents/skills/$NAME" "$HOME/.claude/skills/$NAME"
  # Codex reads ~/.agents/skills directly. Older Codex builds read ~/.codex/skills.
  if [[ -d "$HOME/.codex/skills" ]]; then
    ln -sfn "../../.agents/skills/$NAME" "$HOME/.codex/skills/$NAME"
  fi
}

case "$mode" in
  install)
    [[ -f "$REPO_DIR/SKILL.md" ]] || { echo "No skill at $REPO_DIR" >&2; exit 1; }
    have="$(version_of "$HOME_DIR")"; want="$(version_of "$REPO_DIR")"
    if newer "$have" "$want" && [[ "${FORCE:-0}" != "1" ]]; then
      echo "Installed v$have is newer than the repo's v$want. Publish it instead, or rerun with FORCE=1." >&2
      exit 1
    fi
    mkdir -p "$HOME_DIR"
    rsync -a --exclude .git "$REPO_DIR/" "$HOME_DIR/"
    chmod +x "$HOME_DIR/sync.sh"
    link_for_agents
    echo "Installed v$want to $HOME_DIR (was v$have)."
    ;;
  publish)
    [[ -f "$HOME_DIR/SKILL.md" ]] || { echo "No installed skill at $HOME_DIR" >&2; exit 1; }
    branch="$(git -C "$repo" rev-parse --abbrev-ref HEAD)"
    if [[ "$branch" == "main" ]]; then
      echo "This checkout is on main. Create a branch first." >&2
      exit 1
    fi
    mkdir -p "$REPO_DIR" "$repo/.claude/skills"
    rsync -a --exclude .git "$HOME_DIR/" "$REPO_DIR/"
    ln -sfn "../../.agents/skills/$NAME" "$repo/.claude/skills/$NAME"
    echo "Copied v$(version_of "$HOME_DIR") into $REPO_DIR on branch $branch."
    echo "Next: git add .agents/skills/$NAME .claude/skills/$NAME && git commit && git push, then open or update a PR to main."
    ;;
  *)
    echo "Unknown mode: $mode (use install or publish)" >&2
    exit 1
    ;;
esac
