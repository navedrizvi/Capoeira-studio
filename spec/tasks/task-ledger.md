# Capoeira Sequencia Task Ledger

Status: initial GitOps scaffold  
Branch convention: `agent/<lane>/<task-id>`  
Worktree convention: `../wt-<task-id-lowercase>`  

## Merge Conveyor Queues

Use these queue states for every task packet:

| Queue | Meaning | Required fields |
|---|---|---|
| `ready` | Dependencies satisfied and no file collision | owner, workstream, allowed paths |
| `active` | Agent is implementing in a worktree/branch | owner, branch/worktree, changed paths |
| `review` | Local checks passed; waiting review or human gate | review lane, artifacts, gate path if any |
| `blocked` | Waiting on schema, merge, artifact, or human gate | blocker, next unblock action |
| `done` | Merged or otherwise completed | commit/PR reference, checks run |

Merge dependency CRs before consumer CRs: schema/contracts -> generated artifacts -> Rust reference engines/CLIs -> golden vectors -> TS engine equivalence -> API/web consumers -> user-facing integration -> content/polish.

## Workstreams

| Workstream | Primary paths | Collision rule |
|---|---|---|
| Contracts | `crates/schema-types/**`, `crates/schema-gen/**`, generated schemas/types | exclusive; one active schema CR at a time |
| Rust engines | `crates/motion-core/**`, `crates/rhythm-core/**`, `crates/cli-*` | motion/rhythm can split after schemas exist |
| TS runtime/web | `packages/web/**`, `packages/shared/**` | `packages/web/src/engine/**` belongs to TS engine equivalence work |
| API/parser/storage | `apps/api/**`, `cli/**` | parser changes coordinate with ontology changes |
| Content | `content/**`, `library/sequences/**` | semantic and animated-move changes require human gates |
| Ops/review | `scripts/**`, `.github/**`, `ops/**`, `spec/gates/**`, `spec/tasks/**` | gate semantics require explicit coordination |
| Review/QA | `review/**`, artifact packs, acceptance tests | creates follow-up task packets, not loose notes |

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

| Task ID | Title | Packet | Queue | Workstream | Owner | Branch/worktree | Changed paths | Blocker / next action | Review |
|---|---|---|---|---|---|---|---|---|---|
| OPS-001 | Repo hygiene and GitOps baseline | [OPS-001](task-packets/OPS-001.md) | done | Ops/review | Codex | `main` | `.github/**`, `ops/**`, `scripts/**`, `spec/tasks/**`, `justfile`, `.env.example`, `.gitignore` | none | local |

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
