# CONTENT-001: Minimal Sample Content Pack

## Slice

Contracts spine.

## Linked Requirements

- Requirement 2: Ontology
- Requirement 3: Motion engine
- Requirement 4: Rhythm engine
- Requirement 34: Content baseline

## Goal

Create the smallest valid content set for the first vertical slice: one toque, one pose pair, one move, and one sequence.

## Allowed Paths

- `content/ontology/**`
- `content/moves/**`
- `content/poses/**`
- `content/toques/**`
- `content/eval/**`
- `library/sequences/.gitkeep`

## Inputs

- Generated schemas from SCHEMA-003.
- Builder-provided minimal assumptions for ginga and Sao Bento Grande Regional.

## Outputs

- `content/toques/sao_bento_grande_regional.json`
- `content/ontology/ginga.json`
- `content/poses/ginga_left.json`
- `content/poses/ginga_right.json`
- `content/moves/ginga_basic.json`
- `content/eval/corpus.json` with at least one prompt

## Tests Required

- Schema validation for every JSON file.
- Round-trip load using schema types.

## Artifact Requirements

- None.

## Reviewer Routing

- Local checks.
- Human semantic review for toque and movement assumptions.

## Invariants

- Mark content as starter/demo if not builder-validated.
- Do not pretend sample movement data is authoritative.
- Surface missing/placeholder status honestly.
