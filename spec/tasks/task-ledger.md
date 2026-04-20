# Capoeira Sequencia Task Ledger

Status: active MVP ledger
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

Merge dependency CRs before consumer CRs: schema/contracts -> TS pose/rhythm/parser helpers -> Movement Studio -> content JSON -> web consumers -> user-facing integration -> hardening.

## Workstreams

| Workstream | Primary paths | Collision rule |
|---|---|---|
| Contracts | `packages/shared/src/schemas/**`, schema tests, fixtures | exclusive; one active schema CR at a time |
| TS engines/parser | `packages/shared/src/engine/**`, `packages/shared/src/parser/**` | motion/rhythm/parser can split after schemas exist |
| Movement Studio | `tools/movement-studio/**` | source/trace/connection editor changes coordinate with schemas |
| TS runtime/web | `packages/web/**` | consumes shared helpers; does not redefine schemas |
| Content | `content/**`, `content/sources/**`, `content/reference-corpus/**` | semantic and rendered-move changes require human gates |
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

- Zod schemas in `packages/shared` are the shared contract source of truth.
- Beat clock is the single timing source for playback, audio, export, and previews.
- Builder is the semantic authority for school-specific ontology.
- No silent fallback: uncertainty and missing coverage must surface.
- ML is additive; the product must remain coherent without ML.
- Movement Studio is core internal infrastructure for glossary construction, source provenance, MediaPipe trace drafts, manual correction, and connection authoring.
- Secrets stay in local `.env`; only `.env.example` is committed.

## Slice 0: GitOps Bootstrap

| Task ID | Title | Packet | Queue | Workstream | Owner | Branch/worktree | Changed paths | Blocker / next action | Review |
|---|---|---|---|---|---|---|---|---|---|
| OPS-001 | Repo hygiene and GitOps baseline | [OPS-001](task-packets/OPS-001.md) | done | Ops/review | Codex | `main` | `.github/**`, `ops/**`, `scripts/**`, `spec/tasks/**`, `justfile`, `.env.example`, `.gitignore` | none | local |

Current execution tracker: [docs/execution-plan-tracker.md](../../docs/execution-plan-tracker.md).

Future task packets should be added interactively as work is selected. The next likely packet is `MVP-000` workspace scaffold from the execution tracker.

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
