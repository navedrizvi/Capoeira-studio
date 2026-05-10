# Agent Context Decisions

> Decision memo for the Agent Context Infrastructure (ACI) workstream.
> Owner-greenlit 2026-05-09. See `specs/tasks.md` §ACI for the full task list.
> Scale measurements taken 2026-05-09/10 against the Phase 2 tree.

---

## The Call: Curation Over Retrieval

**Decision:** Invest in curating the repo surface (fattened `AGENTS.md`,
per-task briefs under `specs/agents/`, auto-generated `specs/schema.md`,
structured query CLIs). Do **not** build RAG / embeddings / vector DB /
MCP-over-source at current scale.

**Rationale.** The entire authoritative surface fits in a single modern
context window (~28k tokens of live source + docs, plus a 103 KB generated
universe the agent rarely needs to read). Retrieval infrastructure at this
scale is a solution seeking a problem: the indexing/embedding/query stack
would cost more lines of code and more cognitive overhead than the tax it
removes. Curation is a one-time fix that pays back every agent turn.

**Non-goal (explicit):** RAG, vector DB, embeddings-over-source, semantic
search tools, MCP servers that wrap the source tree. Revisit only if a
trigger hits (see below).

---

## Scale Numbers (measured 2026-05-09/10)

| Surface | Lines | Bytes | Tokens (≈ bytes / 4) |
|---|---:|---:|---:|
| Live source (`src/**/*.ts`, 48 files) | 4,146 | ~100 KB | ~25,000 |
| Tests (`tests/*.ts`) | 1,167 | ~35 KB | ~8,700 |
| Build scripts (`scripts/*.mjs`) | 578 | ~22 KB | ~5,500 |
| Live docs (`docs/*.md` + `specs/*.md`, non-archive) | 5,957 | ~180 KB | ~45,000 |
| `specs/archive/` (reference only) | 2,720 | ~113 KB | ~28,000 |
| Deprecated docs (`.archive/docs/`) | 15,199 | ~530 KB | ~132,000 |
| `content/movements/universe.json` (generated) | 4,442 | 103 KB | ~25,700 |
| Typical movement recipe (e.g. `au.ts`) | ~25 (range 18–45) | ~1.3 KB | ~330 |

Source breakdown: `authoring` 1,469; `domain` 1,846; `render` 383;
`cli.ts` 327; `kernel` 65; `fp` 56. The pose atoms live in
`content/movements/poses/*.json` (2,209 lines authored across 4 family
files).

**Biggest noise source:** deprecated docs at ~132k tokens — larger than the
entire live surface. ACI.1 quarantined them to `.archive/docs/` so agents
stop grepping into `v1`/`v1.5`/`v2`/`v3` plans that no longer describe the
system.

---

## Authoring Tax (pre-ACI baseline)

Task: *"author a new movement recipe from an existing pose vocabulary."*

An agent landing cold reads, in order, before it can produce a correct
recipe:

| # | File | Bytes | Tokens | Purpose |
|---|---|---:|---:|---|
| 1 | `README.md` | 9,903 | ~2,476 | What the project is |
| 2 | `specs/README.md` | 2,241 | ~560 | Read order, scope |
| 3 | `specs/tasks.md` | 41,513 | ~10,378 | What's active |
| 4 | `specs/system-design.md` | 11,860 | ~2,965 | Architecture |
| 5 | `src/domain/types.ts` | 9,668 | ~2,417 | Domain vocabulary |
| 6 | `src/authoring/types.ts` | 4,018 | ~1,005 | Recipe DSL shapes |
| 7 | `src/authoring/movements/au.ts` | 1,344 | ~336 | Worked example |
| | **Total** | **80,547 B** | **~20,137** | |

Hops before useful output: **7 files, ~20k tokens** of setup context per
task. Every authoring turn pays this tax again.

---

## Target Metric (pinned by ACI.0)

> **Target: ≥40% reduction in setup tokens** for the "author a new movement"
> task, baseline vs post-ACI.1–8.

Measurement contract: compare the file list above (baseline) against the
post-ACI read surface for the same task. Tokens estimated as `bytes / 4`.
ACI.9 is the step that records the final measured number against this pin.

---

## Post-ACI Target Surface (projected)

After ACI.1–ACI.8 land, the same task should read:

| # | File | Bytes | Tokens | Status |
|---|---|---:|---:|---|
| 1 | `AGENTS.md` (ACI.2, fattened) | ~6,000 | ~1,500 | **Target** — currently 894 B |
| 2 | `specs/README.md` | 2,241 | ~560 | Unchanged |
| 3 | `specs/schema.md` (ACI.7, auto-emitted) | 6,792 | ~1,698 | **Live** — replaces `types.ts` + `schema.ts` |
| 4 | `specs/agents/authoring-new-movement.md` (ACI.5) | ~12,000 | ~3,000 | **Target** — not yet authored |
| | **Total (projected)** | **~27,033 B** | **~6,758** | |

**Projected reduction: −66%** (~20.1k → ~6.8k tokens). Comfortably exceeds
the ≥40% pin. ACI.9 will confirm against actuals once ACI.2 and ACI.5 are
on disk.

Secondary surface (NOT in the first read; agents hit it on demand via the
query CLIs introduced in ACI.3):

- `npm run author:list --scope=poses --json` — atom index
- `npm run author:describe -- <id>` — single pose/movement card
- `npm run author:storyboard <movement_id>` — checkpoint table

These replace grepping `universe.json` directly (+25k tokens of noise).

---

## Revisit Triggers (open ACI.10 only if either hits)

1. **Scale trigger.** Repo grows past **~500 source files**. Current:
   48 `.ts` files in `src/`. Headroom: ~10× before retrieval becomes
   interesting.
2. **Product trigger.** Phase 3 free-text sequencia resolution ships and
   needs semantic search as a *product feature* (e.g. "find movements that
   exit cocorinha"). At that point embeddings stop being agent plumbing and
   become a user-visible capability — different ROI calculation.

If neither trigger hits: do not speculatively build retrieval
infrastructure. The curation surface is sufficient.

---

## Invariants the ACI Workstream Preserves

1. No ML, no embeddings, no external API calls in `npm test` or CI.
2. Curated artifacts that duplicate source-of-truth data
   (`specs/schema.md`, any future codemap) are freshness-checked the same
   way `content/movements/universe.json` is. See
   `scripts/check-schema-doc-fresh.mjs`.
3. `.archive/` and `specs/archive/` are reference-only — agent configs
   exclude them from default context, and `docs/README.md` points at them
   for audit trails.

---

## Tool-Specific Context Configs (committed)

The universal artifacts (`AGENTS.md`, `specs/agents/*.md`, `specs/schema.md`)
stay canonical. Tool-specific configs only *point at* them — no duplicated
content. All configs below are committed to the repo.

### Kiro CLI (primary)

`.kiro/agents/capoeira-studio.json` — resources glob:
`AGENTS.md`, `specs/README.md`, `specs/tasks.md`, `specs/schema.md`,
`specs/system-design.md`, `specs/agents/**/*.md`, `src/domain/types.ts`,
`src/authoring/types.ts`, `src/authoring/movements/index.ts`,
`content/movements/poses/*.json`. Excludes `.archive/`, `node_modules/`,
`dist/`, `output-movements/`.

### Claude Code / claude-code CLI

`CLAUDE.md` at repo root — read order, key rules, query CLIs, ignore list.
Same curated surface as the Kiro config. Claude Code auto-reads this file
on session start.

### Codex / OpenAI

Codex reads `AGENTS.md` directly — no separate file needed. The existing
`AGENTS.md` already serves as the Codex instructions file.

### Gemini CLI

`GEMINI.md` at repo root — auto-loaded every session. Same curated surface
as CLAUDE.md and codex.md.

### Claude Projects (web UI)

In the file list: `AGENTS.md`, `specs/README.md`, `specs/schema.md`, and
the relevant `specs/agents/<task>.md` brief. Exclude `.archive/`,
`output-movements/`.

---

## Results (to be finalized by ACI.9)

| Metric | Baseline | Post-ACI (projected) | Δ |
|---|---:|---:|---:|
| Setup tokens — author new movement | ~20,137 | ~6,758 | **−66%** |
| Files to read before useful output | 7 | 3–4 | −43–57% |
| Deprecated-doc noise in default context | ~132,000 tokens | 0 (quarantined) | −100% |

Target `≥40%` reduction. Projected −66%. Final measurement — against actual
`AGENTS.md` and `specs/agents/authoring-new-movement.md` once committed —
lands in ACI.9 alongside the close/continue call.
