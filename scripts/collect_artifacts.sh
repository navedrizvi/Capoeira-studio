#!/usr/bin/env bash
set -euo pipefail

stamp="$(date +%Y%m%d-%H%M%S)"
out_dir="review/artifacts/${stamp}"
mkdir -p "$out_dir"

{
  echo "# Artifact Pack ${stamp}"
  echo
  echo "## Git"
  git status --short --branch || true
  echo
  echo "## Recent Commits"
  git log --oneline -10 || true
  echo
  echo "## Workspace Files"
  rg --files -uu | sed 's#^#- #'
} > "${out_dir}/summary.md"

echo "Wrote ${out_dir}/summary.md"
