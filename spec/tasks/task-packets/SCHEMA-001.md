# SCHEMA-001: Rust Workspace And Schema Crate Skeleton

## Slice

Contracts spine.

## Linked Requirements

- Requirement 18: Rust-sourced cross-language type generation
- Requirement 19: CLI toolkit
- Requirement 31: Determinism and correctness

## Goal

Create the minimal Rust workspace and a `schema-types` crate that compiles.

## Allowed Paths

- `Cargo.toml`
- `crates/schema-types/**`
- `crates/schema-gen/**`
- `justfile`

## Inputs

- `.kiro/specs/capoeira-sequencia-mvp/design.md`
- `docs/mvp_tech.md`

## Outputs

- Rust workspace root.
- `crates/schema-types` library crate.
- Minimal exported placeholder type with serde support.
- Initial unit test proving the crate compiles and serializes.

## Tests Required

- `cargo test -p schema-types`
- `cargo fmt --check`

## Artifact Requirements

- None.

## Reviewer Routing

- Local checks.
- Codex targeted review if workspace structure deviates from design.

## Invariants

- No business logic yet.
- No frontend/backend scaffolding in this task.
- Keep dependency set minimal.
