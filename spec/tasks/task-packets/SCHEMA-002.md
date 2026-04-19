# SCHEMA-002: Core Schema Types V1

## Slice

Contracts spine.

## Linked Requirements

- Requirement 2: Ontology
- Requirement 3: Motion engine pose contracts
- Requirement 4: Rhythm engine toque contracts
- Requirement 11: Sequence library
- Requirement 18: Schema strategy
- Requirement 30: Schema evolution

## Goal

Implement v1 Rust schema structs/enums for the core data model: Pose, Move, Toque, Sequence, LibraryEntry, and OntologyEntry.

## Allowed Paths

- `crates/schema-types/**`

## Inputs

- `.kiro/specs/capoeira-sequencia-mvp/design.md`
- `.kiro/specs/capoeira-sequencia-mvp/requirements.md`

## Outputs

- Versioned Rust types with serde derives.
- Round-trip tests for representative fixtures.
- Basic validation helpers only where they are structural and obvious.

## Tests Required

- `cargo test -p schema-types`
- `cargo fmt --check`

## Artifact Requirements

- None.

## Reviewer Routing

- Local checks.
- Codex targeted review.

## Invariants

- Rust types are contracts, not parser or engine logic.
- Preserve Portuguese/English display-name separation.
- Include review status and conflict-set support for ontology entries.
- Include designed-in-but-deferred fields only where the current design explicitly names them.
