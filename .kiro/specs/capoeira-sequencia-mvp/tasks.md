# Implementation Plan: Capoeira Sequencia MVP

## Overview

This plan follows the simplified MVP build order from the design: foundation scaffold → contracts spine → minimal motion engine → minimal rhythm engine → **ginga-in-terminal proof** → minimal playback loop → minimal parser loop → editor correction loop → persistence + notes → full view grid + export → glossary + suggestions → eval harness + content baseline → ops hardening → stretch systems (book ingestion, Carybé, pose-estimation-assisted authoring). Each phase is a thin vertical slice that is independently testable and validatable. Tasks are ordered so each builds on the previous — no hanging or orphaned code.

**Shortest path to proving the product:** parse → edit → play → export with ONE move, ONE toque, ONE view. Everything else scales from that working loop.

**Languages:** Rust (core engine, schemas, CLIs), TypeScript/React (frontend, renderers, audio, editor), TypeScript/Hono (parser, library API, storage, eval harness).

**Testing:** Property-based tests (`proptest` for Rust, `fast-check` for TypeScript) are written alongside each engine slice. Unit tests and golden-output tests complement property tests. `vitest` for TypeScript.

**Task class prefixes:** SCHEMA-\*, RUST-\*, PARSER-\*, PLAYBACK-\*, UI-\*, EXPORT-\*, STORAGE-\*, EVAL-\*, UX-\*, OPS-\*, CONTENT-\*

**Human verification gates (🔴 HUMAN CHECKPOINT):** The agent MUST stop and write a Filesystem_Gate under `spec/gates/pending/{task_id}.md` before proceeding past these gates. WhatsApp/email/desktop notifications are optional best-effort alerts; the gate file is authoritative. See Requirement 32.15–32.18.

**LLD Reference:** Each task references sections in `lld-module-contracts.md` (#[[file:.kiro/specs/capoeira-sequencia-mvp/lld-module-contracts.md]]) for exact file paths, type signatures, behavior contracts, and DO NOT constraints. When a task says "see LLD-X.Y", the agent MUST read that section before implementing.

## Tasks

---

### Phase 0 — Foundation Scaffold and GitOps Setup

- [ ] 1. Phase 0 — Foundation Scaffold and GitOps Setup
  - [ ] 1.1 OPS-001: Initialize monorepo structure and tooling scaffold
    **What:** Create the full directory tree and configuration files for the polyglot monorepo.
    **LLD Reference:** LLD-1.1 (schema-types crate structure), LLD-15 (dependency map)
    **Exact files to create:**
    - `Cargo.toml` — Rust workspace root. Members: `crates/schema-types`, `crates/schema-gen`, `crates/motion-core`, `crates/rhythm-core`, `crates/cli-validate`, `crates/cli-timeline`, `crates/cli-project`, `crates/cli-pose-at-beat`, `crates/cli-render-plan`, `crates/cli-export-plan`, `crates/motion-wasm` (stub only — Phase 4).
    - `crates/schema-types/Cargo.toml` — dependencies: `serde = { version = "1", features = ["derive"] }`, `serde_json = "1"`, `schemars = "0.8"`, `ts-rs = { version = "9", features = ["serde-compat"] }`. Dev-dependencies: `proptest = "1"`.
    - `crates/motion-core/Cargo.toml` — depends on `schema-types = { path = "../schema-types" }`.
    - `crates/rhythm-core/Cargo.toml` — depends on `schema-types = { path = "../schema-types" }`.
    - Each `crates/cli-*/Cargo.toml` — depends on `schema-types`, `motion-core` or `rhythm-core` as needed, plus `clap = { version = "4", features = ["derive"] }` and `serde_json = "1"`.
    - `crates/motion-wasm/Cargo.toml` — stub only. Contains a comment: `// Phase 4 — not built in MVP. See spec/adrs/0001-wasm-deferred.md`.
    - `package.json` — npm workspaces root. Workspaces: `["packages/web", "packages/shared", "apps/api"]`.
    - `apps/api/package.json` — dependencies: `hono`, `zod`, `commander`. Dev-dependencies: `vitest`, `fast-check`, `tsx`, `typescript`.
    - `packages/web/package.json` — dependencies: `react`, `react-dom`, `zustand`. Dev-dependencies: `vite`, `@vitejs/plugin-react`, `vitest`, `fast-check`, `typescript`.
    - `justfile` — with ALL commands from design.md §24 (build-rust, build-web, build-api, build-schemas, build-all, test-rust, test-rust-props, test-api, test-web, test-golden, test-engine-equivalence, test-all, lint-rust, lint-ts, lint-all, check-all, schema-gen, dev-api, dev-web, dev-ollama, up, down, wt-create, wt-remove, wt-list, artifact-pack, review-dispatch, human-gate, eval-parse, cli-validate, cli-timeline, cli-pose-at-beat, ginga-terminal, keep-awake). Copy the exact justfile content from design.md §24.
    - `.env.example` — copy exact content from design.md §24.
    - `.gitignore` — copy exact content from design.md §24.
    - `docker-compose.yml` — copy exact content from design.md §24.
    - Empty directory tree: `content/ontology/`, `content/moves/`, `content/poses/`, `content/toques/`, `content/eval/`, `content/eval/results/`, `content/illustrations/`, `library/sequences/`, `exports/`, `docs/`, `spec/tasks/`, `spec/tasks/task-packets/`, `spec/gates/pending/`, `spec/gates/approved/`, `spec/gates/rejected/`, `spec/adrs/`, `ops/reviewer-prompts/`, `scripts/`, `.github/workflows/`, `tests/golden/motion/`, `tests/golden/rhythm/`, `tests/golden/project/`, `tests/golden/cli/`, `packages/shared/`, `cli/`, `pipelines/ingest/`, `pipelines/carybe/`, `review/artifacts/`, `review/queue/`. Add `.gitkeep` in empty directories.
    - `spec/tasks/task-ledger.md` — with Merge_Conveyor queues: `ready`, `active`, `review`, `blocked`. Include fields: task_id, owner, branch/worktree, changed_paths, blockers, next_unblock_action, workstream.
    - `spec/adrs/0001-wasm-deferred.md` — brief ADR explaining WASM is deferred to Phase 4.
    - `spec/adrs/0002-ts-runtime-rust-reference.md` — brief ADR explaining TS engine ports golden-tested against Rust CLI.
    - `spec/adrs/0003-no-python-in-runtime.md` — brief ADR explaining no Python in runtime path.
    **Done when:**
    - `cargo build --workspace` succeeds (even if crates have only `lib.rs` stubs)
    - `npm install` succeeds
    - `just build-rust` runs without error
    - All directories exist
    - `.env.example` contains all variables from design.md §24
    **DO NOT:**
    - Add any implementation code to crates — only `Cargo.toml` + empty `src/lib.rs` or `src/main.rs` stubs
    - Install Python or any Python packages
    - Create Docker images — only the `docker-compose.yml` file
    - Add dependencies not listed above
    _Requirements: 32.1, 32.2, 32.12, 28.2_

  - [ ] 1.2 OPS-002: Create PR template, CI workflows, and reviewer prompt templates
    **What:** Create GitHub Actions CI, PR template, and reviewer prompts.
    **Exact files to create:**
    - `.github/pull_request_template.md` — copy EXACT content from design.md §24 "PR Template" section.
    - `.github/workflows/ci.yml` — copy EXACT content from design.md §24 "GitHub Actions CI" section. Four jobs: `rust`, `schemas`, `web`, `engine-equivalence`.
    - `ops/reviewer-prompts/google_bulk_review.md` — copy EXACT content from design.md §24.
    - `ops/reviewer-prompts/codex_pr_review.md` — copy EXACT content from design.md §24.
    - `ops/reviewer-prompts/human_checkpoint.md` — copy EXACT content from design.md §24.
    **Done when:**
    - All 5 files exist with correct content
    - CI YAML is valid (check with `python3 -c "import yaml; yaml.safe_load(open('.github/workflows/ci.yml'))"` or equivalent)
    **DO NOT:**
    - Modify any existing files
    - Add CI jobs not in the design
    - Add secrets or API keys to CI config
    _Requirements: 32.4, 32.5, 32.6, 32.13_

---

### Phase 1 — Contracts Spine (Rust Schema Types, Generation, Validators)
