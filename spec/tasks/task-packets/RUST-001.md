# RUST-001: Toque Timeline CLI Vertical Slice

## Slice

Deterministic engine vertical slice.

## Linked Requirements

- Requirement 4: Rhythm engine
- Requirement 19: CLI toolkit
- Requirement 31: Determinism and correctness

## Goal

Implement a minimal Rust CLI that reads a Toque JSON and tempo, then emits beat events for a requested beat range.

## Allowed Paths

- `Cargo.toml`
- `crates/schema-types/**`
- `crates/rhythm-core/**`
- `crates/cli-timeline/**`
- `tests/golden/timeline/**`
- `justfile`

## Inputs

- Toque schema from SCHEMA-002.
- Sample toque from CONTENT-001.

## Outputs

- `cli-timeline` command.
- Pure rhythm timing function.
- Golden test for sample toque.

## Tests Required

- `cargo test`
- CLI golden-output test.
- Determinism test: identical input emits identical output.

## Artifact Requirements

- CLI output sample may be attached to PR.

## Reviewer Routing

- Local checks.
- Codex targeted review.

## Invariants

- No audio generation in this task.
- No wall-clock real-time scheduler in this task.
- Beat-to-ms math must derive from tempo and remain deterministic.
