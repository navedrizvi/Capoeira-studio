# Implementation Plan - Capoeira Sequencia Beta MVP: Au Pose Strip (v5)

> Agent note: this is part of an agent-neutral spec pack. Read `00-agent-brief.md`, `requirements.md`, and `design.md` before using this checklist.

## Current Repo State

The beta CLI slice is implemented as a local TypeScript CLI and SVG renderer. The active source of truth is `content/movements/universe.json`, shaped as a small capoeira universe:

```text
pose_atoms -> reversible_movement_function -> resolved_render_view -> SVG output
```

The repo does not currently contain a Hono/local dev server or browser client source. Instead, the CLI writes SVG files plus static `index.html` preview files under `output-movements/au/...`.

## Completed

- [x] 1. Minimal TypeScript scaffold
  - [x] 1.1 Added `package.json`, `package-lock.json`, and `tsconfig.json`
  - [x] 1.2 Added `src/domain/` for pure domain types and validation
  - [x] 1.3 Added `src/render/` for projection and SVG rendering
  - [x] 1.4 Added `src/cli.ts` as the local beta entrypoint
  - [x] 1.5 Added Node test runner coverage under `tests/`
  - [x] 1.6 Added README commands and a movement glossary table

- [x] 2. DDD-style capoeira domain core
  - [x] 2.1 Defined 15-joint skeleton constants and bone connections in `src/domain/types.ts`
  - [x] 2.2 Defined `Pose` and `CanonicalPose`
  - [x] 2.3 Defined `Movement` as a `reversible_pose_function`
  - [x] 2.4 Defined `PoseInterface` with `entry`, `through`, and `exit`
  - [x] 2.5 Defined `ResolvedMovement` as the renderer-facing adapter
  - [x] 2.6 Added future-facing `Sequence`, `Dialogue`, `Rhythm`, `Lineage`, `RodaState`, and `CapoeiraUniverse`
  - [x] 2.7 Preserved the rule that persistent movements reference pose atoms and do not embed flat pose keyframes

- [x] 3. Runtime validation and movement resolution
  - [x] 3.1 Added `parseCapoeiraUniverseJson`
  - [x] 3.2 Added `resolveMovement`
  - [x] 3.3 Kept `parseMovementJson` as the beta convenience path returning resolved `au`
  - [x] 3.4 Validates top-level `pose_atoms`
  - [x] 3.5 Validates `au.pose_interface`
  - [x] 3.6 Validates inverse pose interface for reversible movements and allows cyclic movements without inverse
  - [x] 3.7 Validates transitions connect adjacent referenced pose atoms
  - [x] 3.8 Validates all five pose atoms have all 15 joints with finite coordinates

- [x] 4. Hand-authored Au domain JSON
  - [x] 4.1 Authored `content/movements/au.json`
  - [x] 4.2 Stored five top-level pose atoms: `CP1`, `CP2`, `CP3`, `CP4`, `CP1_STEP_EXIT`
  - [x] 4.3 Encoded `au` as a movement function referencing those atoms through `pose_interface`
  - [x] 4.4 Added `au_inverse`
  - [x] 4.5 Added `beta_even_5` rhythm contract
  - [x] 4.6 Added `neutral_beta` lineage dialect
  - [x] 4.7 Added body contact, angle, phase, momentum, and transition metadata

- [x] 5. Au pose readability
  - [x] 5.1 CP1 renders as standing start/exit
  - [x] 5.2 CP2 renders as the one-hand entry silhouette from the reference image
  - [x] 5.3 CP3 renders as inverted support
  - [x] 5.4 CP4 renders as the one-hand exit silhouette from the reference image
  - [x] 5.5 CP1_STEP_EXIT renders as a standing recovery panel
  - [x] 5.6 Front view is the only active view for beta

- [x] 6. Projection and SVG renderer
  - [x] 6.1 Projects 3D pose atoms to normalized 2D front-view coordinates
  - [x] 6.2 Uses one stable projection box across the resolved Au movement
  - [x] 6.3 Renders bones and joint markers from the 15-joint skeleton
  - [x] 6.4 Distinguishes arms/hands from legs/feet in SVG metadata and styling
  - [x] 6.5 Emphasizes grounded contact points
  - [x] 6.6 Renders one five-panel Au strip from the resolved movement interface

- [x] 7. CLI output
  - [x] 7.1 `npm run cli -- au` writes the default output directory
  - [x] 7.2 `--mode strip` writes one `au-front-strip.svg`
  - [x] 7.3 `--mode panels` writes five individual CP SVG files
  - [x] 7.4 `--out` supports custom output directories
  - [x] 7.5 Manifest output records `domain_contract`, `pose_interface`, and resolved `pose_atoms`
  - [x] 7.6 Static `index.html` preview files are generated with CLI outputs

- [x] 8. README and rendered movement glossary
  - [x] 8.1 README documents current CLI commands
  - [x] 8.2 README includes a `Movement Glossary` table
  - [x] 8.3 README renders `output-movements/au/test-runs/cli-strip/au-front-strip.svg` once
  - [x] 8.4 README lists the individual test-run SVG paths in the glossary row
  - [x] 8.5 Added a dedicated README artifact render command; normal integration tests continue writing to system temp directories

- [x] 9. Verification
  - [x] 9.1 `npm test` passes
  - [x] 9.2 `npm run test:integration` passes
  - [x] 9.3 `git diff --check` passes
  - [x] 9.4 CLI tests render into system temp directories without touching committed output paths

## Current Output Paths

Default CLI output:

```text
output-movements/au/au/stick-figure/
  front/
    au-cp1-ginga-rlb.svg
    au-cp2-au-cp2.svg
    au-cp3-au-cp3.svg
    au-cp4-au-cp4.svg
    au-cp5-au-cp5.svg
    au-cp6-au-cp6.svg
    au-cp7-ginga-rlb.svg
  au-front-strip.svg
  manifest.json
  index.html
```

Committed README example artifacts:

```text
output-movements/au/test-runs/cli-strip/
  au-front-strip.svg
  manifest.json
  index.html

output-movements/au/test-runs/cli-panels/
  front/
    au-cp1-ginga-rlb.svg
    au-cp2-au-cp2.svg
    au-cp3-au-cp3.svg
    au-cp4-au-cp4.svg
    au-cp5-au-cp5.svg
    au-cp6-au-cp6.svg
    au-cp7-ginga-rlb.svg
  manifest.json
  index.html
```

## Not Yet Implemented

- [ ] 10. Local browser app/server
  - [ ] 10.1 Add Hono or equivalent local server if still desired
  - [ ] 10.2 Serve a first-screen browser renderer from source, not only generated `index.html`
  - [ ] 10.3 Show load/validation errors visibly in the browser
  - [ ] 10.4 Keep server logic filesystem-only: no DB, auth, parser, LLM, or ML

- [ ] 11. Composition grammar beyond single Au
  - [x] 11.1 Model Phase 2 movements in order: `Ginga`, `Meia Lua de Frente`, then `Queixada`
  - [ ] 11.1a Treat movement composition as the higher-level feature area; keep `Sequence` as the concrete low-level domain object
  - [ ] 11.2 Add sequence validation where movement exit pose must match next movement entry pose
  - [ ] 11.3 Add rhythm-aware composition checks beyond the placeholder `beta_even_5`
  - [ ] 11.4 Add dialogue/roda-state examples only after sequence composition is real
  - [x] 11.5 Expand the movement glossary targets to `Ginga`, `Meia Lua de Frente`, and `Queixada`
  - [x] 11.6 Preserve owner shorthand aliases: `mia lua frent`, `quesada`, and `Quesada`
  - [x] 11.7 Capture start/end parity: Ginga and Queixada exit opposite; Meia Lua de Frente exits same
  - [x] 11.8 Add pattern-language metadata for front/back hands and legs before choosing final CP boundaries
  - [ ] 11.9 Consider a simple static pattern-language SVG render that mirrors the owner's notebook notation
  - [x] 11.10 Add `Cocorinha` as its own movement and reference it from Ginga CP2/middle step
  - [x] 11.11 Add `Esquiva de Lado` as its own movement and reference it from Queixada
  - [x] 11.12 Update existing `au` additively to seven CPs: add a right-leg-back ginga entry CP before the existing five core Au CPs and a right-leg-back ginga exit CP after them
  - [x] 11.13 When the seven-CP Au update lands, update `AU_CANONICAL_ORDER`, Au semantic validation, CLI integration expectations, generated output artifacts, and the root README render in the same change
  - [ ] 11.14 Rework `Queixada`: refine current `Esquiva de Lado` CP quality
  - [x] 11.15 Rework `Queixada`: insert a placeholder `Step Fienta` CP between CP1 and `Esquiva de Lado`
  - [x] 11.16 Keep the Au family grouped in glossary/spec tables as regular `au`, one-hand `au_de_uma_mao`, then no-hand/aerial `au_sem_mao`
  - [x] 11.17 Add/support `au_de_uma_mao` (`Au de uma mão`) as the one-hand cartwheel Phase 2 glossary movement
  - [x] 11.18 Add/support `au_sem_mao` (`Au sem mão`) as the no-hand/aerial cartwheel Phase 2 glossary movement
  - [x] 11.19 Add/support `Esquiva de Lado` as a Phase 2 support movement
  - [ ] 11.20 Refine `Step Fienta` from placeholder into one concrete step fienta variant
  - [ ] 11.21 Add `Martelo` as a Phase 2 glossary movement
  - [ ] 11.22 Add `Armada` as a Phase 2 glossary movement
  - [ ] 11.23 Add `Chapa` as a Phase 2 glossary movement
  - [ ] 11.24 Add `Meia Lua de Compasso` as a Phase 2 glossary movement

- [ ] 12. Authoring and motion quality
  - [ ] 12.1 Add a pose authoring workflow or lightweight editor
  - [ ] 12.2 Add rendered transition/in-between support
  - [ ] 12.3 Add timing/rhythm playback
  - [ ] 12.4 Improve anatomical fidelity beyond stick figures while preserving pose atoms as the source of truth

## Post-Beta Backlog

- Add more movements after Au proves the data/render loop
- Add a movement glossary page generated from domain data
- Add front-view animation from transition metadata
- Add rhythm/time playback and composition validation
- Add parser/glossary work only after the pose grammar is trustworthy
- Revisit Rust/WASM only after the TypeScript JSON contract is stable
- Revisit back view only after front-view Au and additional movement composition are solid
