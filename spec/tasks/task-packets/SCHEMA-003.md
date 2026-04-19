# SCHEMA-003: TypeScript And JSON Schema Generation

## Slice

Contracts spine.

## Linked Requirements

- Requirement 18: Schema strategy
- Requirement 19: CLI toolkit
- Requirement 30: Schema evolution

## Goal

Generate TypeScript type definitions and JSON Schema artifacts from the Rust schema types.

## Allowed Paths

- `crates/schema-types/**`
- `crates/schema-gen/**`
- `packages/web/src/types/**`
- `services/backend/app/schemas/generated/**`
- `content/**/_schema.json`
- `justfile`

## Inputs

- Output of SCHEMA-002.

## Outputs

- Reproducible schema generation command.
- Generated TypeScript definitions.
- Generated JSON Schema files.
- Test or check that generated artifacts are current.

## Tests Required

- `cargo test`
- schema generation command
- generated-artifact freshness check

## Artifact Requirements

- None.

## Reviewer Routing

- Local checks.
- Codex targeted review.

## Invariants

- Generated artifacts must not be hand-edited.
- Schema versions must be present on core persisted types.
