# Capoeira Sequencia Task Ledger

Status: initial GitOps scaffold  
Branch convention: `agent/<lane>/<task-id>`  
Worktree convention: `../wt-<task-id-lowercase>`  

## Operating Rules

- One task packet per branch.
- No unrelated edits in a task branch.
- Task packets define allowed paths before implementation starts.
- Local checks are required before PR.
- Premium review is batched through artifact packs and queue entries.
- Human review gates ontology semantics, UX trust, rendering usefulness, and tone.

## Global Invariants

- Rust schemas are the shared contract source of truth.
- Beat clock is the single timing source for playback, audio, export, and previews.
- Builder is the semantic authority for school-specific ontology.
- No silent fallback: uncertainty and missing coverage must surface.
- ML is additive; the product must remain coherent without ML.
- CLI and UI behavior must stay aligned.
- Secrets stay in local `.env`; only `.env.example` is committed.

## Slice 0: GitOps Bootstrap

| Task ID | Title | Packet | Status | Review |
|---|---|---|---|---|
| OPS-001 | Repo hygiene and GitOps baseline | [OPS-001](task-packets/OPS-001.md) | scaffolded | local |

Future task packets should be added interactively as work is selected. Do not pre-seed implementation tasks without builder approval.

## Review Queue Use

Queue a review request after local checks and artifact collection:

```bash
./scripts/enqueue_review.py \
  --task-id OPS-001 \
  --lane google \
  --summary "GitOps baseline review" \
  --artifact-dir review/artifacts/<stamp>
```

Check queue status:

```bash
./scripts/review_queue_status.py
```
