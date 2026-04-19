#!/usr/bin/env bash
set -euo pipefail

required_files=(
  ".gitignore"
  ".gitattributes"
  ".env.example"
  ".github/pull_request_template.md"
  ".github/workflows/gitops.yml"
  "ops/review-policy.md"
  "ops/mac-host-setup.md"
  "ops/reviewer-prompts/google_bulk_review.md"
  "ops/reviewer-prompts/codex_pr_review.md"
  "ops/reviewer-prompts/human_checkpoint.md"
  "spec/tasks/task-ledger.md"
  "scripts/new_worktree.sh"
  "scripts/collect_artifacts.sh"
  "scripts/enqueue_review.py"
  "scripts/review_queue_status.py"
)

for path in "${required_files[@]}"; do
  test -f "$path" || {
    echo "missing required file: $path" >&2
    exit 1
  }
done

for task in OPS-001 OPS-002 SCHEMA-001 SCHEMA-002 SCHEMA-003 CONTENT-001 RUST-001 WEB-001 BACKEND-001 E2E-001; do
  test -f "spec/tasks/task-packets/${task}.md" || {
    echo "missing task packet: ${task}" >&2
    exit 1
  }
  grep -q "$task" spec/tasks/task-ledger.md || {
    echo "task ledger does not reference: ${task}" >&2
    exit 1
  }
done

if [[ -f .env ]]; then
  echo ".env exists locally; verifying git is ignoring it"
  git check-ignore .env >/dev/null
fi

python3 scripts/review_queue_status.py >/dev/null
echo "gitops scaffold ok"
