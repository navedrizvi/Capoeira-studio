#!/usr/bin/env bash
set -euo pipefail

if [[ $# -lt 2 ]]; then
  echo "usage: $0 TASK_ID LANE [BASE_BRANCH]" >&2
  echo "example: $0 SCHEMA-001 schema main" >&2
  exit 64
fi

task_id="$1"
lane="$2"
base_branch="${3:-main}"

slug="$(echo "$task_id" | tr '[:upper:]' '[:lower:]')"
branch="agent/${lane}/${task_id}"
worktree="../wt-${slug}"

git fetch --all --prune || true
git worktree add "$worktree" -b "$branch" "$base_branch"

echo "Created worktree: $worktree"
echo "Branch: $branch"
