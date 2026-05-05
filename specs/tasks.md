# Tasks

## Phase 2 — Glossary Completion

### Authoring Architecture (Phase B)

- [ ] Pose modifier grammar: extend `derived_from` with typed `modifiers: PoseModifier[]`. See `archive/llm-authoring-handoff.md` §5.2.
- [ ] Anatomical pose-atom renames (`Q_CP3` → `CROSS_STEP_RIGHT_TO_LEFT`, etc.). See `archive/llm-authoring-handoff.md` §5.3.

### New Movements

- [ ] Martelo - front leg - land sideways
- [ ] Martelo - front leg - land back
- [ ] Martelo - back leg - land sideways
- [ ] Martelo - back leg - land back
- [ ] Chapa
- [ ] Armada
- [ ] Meia Lua de Compasso - two hands
- [ ] Meia Lua de Compasso - one hand

For each: pose JSON + recipe TS → `author:build` → tests → `render:readme` → update `movement-glossary.md`.

### Content-Quality Fixes

Address `docs/capoeira_feedback_5_3.md` before Phase 2 close:

- [ ] Ginga base stances: grounded feet, athletic width
- [ ] Kick ordering: mechanically truthful (validators already enforce generically)
- [ ] Bênção: deliberate chamber revision (don't silently insert `MLF_CP3`)
- [ ] Cocorinha hands: deliberate ground-support or guarda
- [ ] User-facing names: `Step Finta` and `Bênção` in prose

## Phase 3 — Sequencia Notebook MVP

Starts after Phase 2 glossary is complete. NOT in scope: ML, accounts, backend, parser, MediaPipe, Rust/WASM.

- [ ] Free-text sequencia input (aliases, normalization, did-you-mean)
- [ ] Stitched strip with stance trace
- [ ] Stance-mismatch feedback (loud errors, then fix suggestions)
- [ ] Deterministic 24fps mechanical clip (SLERP interpolation, no ML)
- [ ] localStorage saves
- [ ] Whole-sequencia mirror toggle
- [ ] Variant chips for ambiguous families

## Later

Side/3/4 renderer, BPM controls, GIF export, CondMDI/MDM, accounts, roda mode.
