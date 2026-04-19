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

## Slice 0: GitOps And Contracts Bootstrap

| Task ID | Title | Packet | Status | Review |
|---|---|---|---|---|
| OPS-001 | Repo hygiene and GitOps baseline | [OPS-001](task-packets/OPS-001.md) | scaffolded | local |
| OPS-002 | Canonical docs and layout decision | [OPS-002](task-packets/OPS-002.md) | ready | local + human |
| SCHEMA-001 | Rust workspace and schema crate skeleton | [SCHEMA-001](task-packets/SCHEMA-001.md) | ready | local + Codex |
| SCHEMA-002 | Core schema types v1 | [SCHEMA-002](task-packets/SCHEMA-002.md) | ready | local + Codex |
| SCHEMA-003 | TypeScript and JSON Schema generation | [SCHEMA-003](task-packets/SCHEMA-003.md) | ready | local + Codex |
| CONTENT-001 | Minimal sample content pack | [CONTENT-001](task-packets/CONTENT-001.md) | ready | local + human |
| RUST-001 | Toque timeline CLI vertical slice | [RUST-001](task-packets/RUST-001.md) | ready | local + Codex |
| WEB-001 | React web shell and canvas placeholder | [WEB-001](task-packets/WEB-001.md) | ready | local + Google + human |
| BACKEND-001 | FastAPI backend shell and health endpoint | [BACKEND-001](task-packets/BACKEND-001.md) | ready | local |
| E2E-001 | First local smoke pipeline | [E2E-001](task-packets/E2E-001.md) | ready | local + Google |

## Review Queue Use

Queue a review request after local checks and artifact collection:

```bash
./scripts/enqueue_review.py \
  --task-id WEB-001 \
  --lane google \
  --summary "First web shell with canvas placeholder" \
  --artifact-dir review/artifacts/<stamp>
```

Check queue status:

```bash
./scripts/review_queue_status.py
```
