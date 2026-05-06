# Capoeira Studio Specs

## Read Order

1. This file — scope and rules
2. `system-design.md` — architecture
3. `movement-glossary.md` — what movements exist
4. `tasks.md` — what to do next

Historical context: `specs/archive/`

Project quickstart: `../README.md`

Broader docs map: `../docs/README.md`

Forward-looking design (read before Phase 2.5, Phase 4, or Phase 5 work — NOT before Phase 2):

- `../docs/capoeira_feedback_5_3.md` — current render truthfulness feedback
- `../docs/capoeira_feedback_5_5.md` — 3D domain formalization + kinesthetic authoring ideation

## Scope

**Phase 2 is active:** complete the blank README glossary rows (see `tasks.md`). Don't expand into Phase 3 browser work, animation, ML, parser, database, or anything not in the explicit glossary list.

**Phase 2.5 (3D Domain Formalization), Phase 4 (Kinesthetic Authoring), and Phase 5 (Rust/WASM Domain Kernel Exploration) are planned but NOT active.** They exist in `tasks.md` so we don't lose the design context. Do not start them without owner greenlight. If you're a quick agent landing in the repo, work Phase 2 only.

## Rules

1. `content/movements/universe.json` is generated — never hand-edit it
2. Don't change rendered figures during refactors
3. Run `npm test` before claiming completion
4. Update `system-design.md` when architecture changes
