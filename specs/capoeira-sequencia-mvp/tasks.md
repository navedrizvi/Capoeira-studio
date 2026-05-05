# Implementation Plan - Capoeira Sequencia Beta MVP

> Agent note: this is part of an agent-neutral spec pack. Read `00-agent-brief.md`, `requirements.md`, `design.md`, `../system-design.md`, and `../../docs/capoeira_feedback_5_3.md` before using this checklist.

## Current Phase Split

Phase 2 is still active. Its remaining product task is to complete the root `README.md` movement glossary list with real rendered CLI artifacts for every blank row.

Phase 3 begins only after those README glossary rows are complete and shareable. Phase 3 is the Sequencia Notebook MVP: composition first, deterministic clip second, local save/mirror/variants around that same path.

## Completed Runtime Foundation

- [x] 1. Minimal TypeScript scaffold
  - [x] 1.1 `package.json`, `package-lock.json`, and `tsconfig.json`
  - [x] 1.2 `src/domain/` for pure domain types and validation
  - [x] 1.3 `src/render/` for projection and SVG rendering
  - [x] 1.4 `src/cli.ts` as the local entrypoint
  - [x] 1.5 Node test runner coverage under `tests/`
  - [x] 1.6 Root README commands and movement glossary table

- [x] 2. Multi-movement capoeira domain core
  - [x] 2.1 15-joint skeleton constants and bone connections
  - [x] 2.2 Top-level `CanonicalPose` atoms referenced by movements
  - [x] 2.3 `Movement` as a pose-interface function
  - [x] 2.4 `ResolvedMovement` renderer adapter
  - [x] 2.5 `Stance` metadata on poses
  - [x] 2.6 `Sequencia` and `ResolvedSequencia` for ordered movement refs
  - [x] 2.7 Runtime mirror support through `mirror_of`
  - [x] 2.8 One-hop `derived_from` pose reuse

- [x] 3. Runtime validation and movement resolution
  - [x] 3.1 Parse `content/movements/universe.json`
  - [x] 3.2 Resolve any current movement by id
  - [x] 3.3 Validate pose atoms, joints, finite coordinates, movement refs, rhythm refs, and lineage refs
  - [x] 3.4 Validate stance/parity claims against entry and exit stances
  - [x] 3.5 Derive unannotated transition pairs from `pose_interface`
  - [x] 3.6 Resolve label templates before rendering
  - [x] 3.7 Reject non-adjacent transition annotations
  - [x] 3.8 Reject movement-embedded `canonical_poses`

- [x] 4. CLI output and committed README artifacts
  - [x] 4.1 `npm run cli -- <movement>` writes SVG, manifest, and static `index.html`
  - [x] 4.2 `npm run cli -- --sequencia <movement...>` writes sequencia SVG, manifest, and static `index.html`
  - [x] 4.3 Root README artifacts are regenerated through `npm run render:readme`
  - [x] 4.4 Normal integration tests write to temporary directories

- [x] 5. Implemented movement definitions/artifacts
  - [x] 5.1 `Ginga`
  - [x] 5.2 `Au`
  - [x] 5.3 `Au de uma mão`
  - [x] 5.4 `Au sem mão`
  - [x] 5.5 `Meia Lua de Frente`
  - [x] 5.6 `Esquiva de Lado`
  - [x] 5.7 `Step Fienta` legacy slug and rendered row
  - [x] 5.8 `Queixada`
  - [x] 5.9 `Queixada (left)` runtime mirror support
  - [x] 5.10 `Bênção`
  - [x] 5.11 `Cocorinha`

## Phase 2 Pending - README Movement Glossary Completion

- [x] 5A. Simplify pose/movement authoring before more glossary expansion
  - [x] 5A.1 Read `../pose-authoring-simplification.md` and keep the work CLI/filesystem-first
  - [x] 5A.2 Add `src/authoring/` types, `defineMovement`, `defineMirrorMovement`, and compiler scaffolding
  - [x] 5A.3 Split pose atoms into modular JSON files under `content/movements/poses/`
  - [x] 5A.4 Add a build command that generates `content/movements/universe.json` and validates it through the existing schema
  - [x] 5A.5 Move simple support movements into TypeScript recipes first (`cocorinha`, `esquiva_de_lado`)
  - [x] 5A.6 Move `ginga`, `step_fienta`, `meia_lua_de_frente`, `queixada`, and `bencao` into recipes
  - [x] 5A.7 Generate pose interfaces, inverse interfaces, transitions, mirror stubs, and pattern metadata from recipes
  - [x] 5A.8 Add technique grammar policies for stance parity, grounded feet with documented legacy Ginga compatibility, ginga width, kick action presence/order, current five-CP Bênção compatibility, and double-load prevention
  - [x] 5A.9 Add regression tests proving the two correction commands are one-file recipe edits: Queixada has no right-leg step-in, and Meia Lua de Frente rendered CP5 is required
  - [x] 5A.10 Add generated universe freshness checking to local verification
  - [x] 5A.11 Do not add browser UI, animation, parser, LLM/ML provider, MediaPipe, database, Rust/WASM, or Movement Studio work

- [ ] 6. Complete every blank README glossary row with real movement content
  - [ ] 6.1 `Martelo - front leg - land sideways`
  - [ ] 6.2 `Martelo - front leg - land back`
  - [ ] 6.3 `Martelo - back leg - land sideways`
  - [ ] 6.4 `Martelo - back leg - land back`
  - [ ] 6.5 `Chapa`
  - [ ] 6.6 `Armada`
  - [ ] 6.7 `Meia Lua de Compasso - two hands`
  - [ ] 6.8 `Meia Lua de Compasso - one hand`
  - [ ] 6.9 For each row, update modular pose JSON and TypeScript recipes, regenerate `content/movements/universe.json`, update tests, README artifacts, and `specs/movement-glossary.md`
  - [ ] 6.10 Do not add rendered placeholder rows for movements that are not implemented

- [ ] 7. Resolve high-level glossary truth feedback before Phase 2 close
  - Compatibility rule: do not change current rendered CP order, pose geometry, or README-visible figures as part of unrelated refactors. Ginga currently renders through Cocorinha, and Bênção currently renders five CPs without `MLF_CP3`; revise them only as explicit owner-approved content-quality work.
  - [ ] 7.1 Replace Cocorinha inside Ginga with an upright `PARALELA` / `GINGA_BASE` atom
  - [ ] 7.2 Fix Ginga base stances so both feet are grounded and the stance reads athletic/wide
  - [ ] 7.3 Lock Meia Lua de Frente and Queixada pose order to real kick mechanics
  - [ ] 7.4 Add or strengthen role-transition validation so load -> lift/arc -> impact/peak -> recovery regressions fail
  - [ ] 7.5 Remove Queixada double-loading unless the owner explicitly keeps it
  - [ ] 7.6 Add a deliberate Bênção chamber CP before impact without reusing the Meia Lua de Frente `MLF_CP3` leg-lift as a hidden refactor shortcut
  - [ ] 7.7 Put Cocorinha hands deliberately in ground support or guarda
  - [ ] 7.8 Migrate user-facing `Step Fienta` text to `Step Finta`; keep or migrate the slug deliberately
  - [ ] 7.9 Use `Bênção` in user-facing prose while keeping ASCII filesystem slugs where needed

- [ ] 8. Phase 2 verification
  - [ ] 8.1 `npm test`
  - [ ] 8.2 `npm run render:readme`
  - [ ] 8.3 `git diff --exit-code README.md output-movements`
  - [ ] 8.4 `git diff --check`

## Phase 3 MVP - Sequencia Notebook

- [ ] 9. Free-text sequencia input
  - [ ] 9.1 Accept plain notes such as `ginga esquiva queixada au ginga`
  - [ ] 9.2 Normalize case, punctuation, hyphens, accents, and extra spaces
  - [ ] 9.3 Support known aliases such as `quesada`, `Quesada`, `mia lua frent`, and `mia lua compasso`
  - [ ] 9.4 Surface unrecognized tokens inline with did-you-mean suggestions
  - [ ] 9.5 Do not add an LLM provider or broad natural-language parser for the MVP

- [ ] 10. Stitched strip with stance trace
  - [ ] 10.1 Resolve movement refs through `resolveSequencia`
  - [ ] 10.2 Collapse duplicate connector poses at joins
  - [ ] 10.3 Preserve movement segment boundaries in the manifest
  - [ ] 10.4 Render a visible stance ribbon under the strip
  - [ ] 10.5 Show beat/rhythm markers where the current data can support them
  - [ ] 10.6 Keep CLI sequencia rendering working while adding any notebook surface

- [ ] 11. Loud and fixable stance mismatch feedback
  - [ ] 11.1 Name both movement ids and both stance ids on mismatch
  - [ ] 11.2 Offer smallest-patch suggestions only after the loud error exists
  - [ ] 11.3 Candidate fixes may include inserting Ginga, mirroring the next move, or swapping to a stance-compatible variant
  - [ ] 11.4 Do not silently auto-insert connectors in the first notebook version

- [ ] 12. Deterministic mechanical clip
  - [ ] 12.1 Build a beat-indexed clip model over resolved sequencia CPs
  - [ ] 12.2 Sample at 24fps
  - [ ] 12.3 Use simple deterministic interpolation before ML
  - [ ] 12.4 Replay on click and play once on load
  - [ ] 12.5 Keep static strips available and tested

- [ ] 13. Local notebook save
  - [ ] 13.1 Save named sequencias to `localStorage`
  - [ ] 13.2 Store date/time and original free-text input
  - [ ] 13.3 Show a local list of saved sequencias
  - [ ] 13.4 No accounts, backend, auth, database, comments, or collaboration in the MVP

- [ ] 14. Whole-sequencia mirror
  - [ ] 14.1 Add one toggle to mirror the whole resolved sequencia
  - [ ] 14.2 Reuse the runtime mirror primitive instead of authoring duplicate pose atoms
  - [ ] 14.3 Keep stance trace and segment metadata coherent after mirroring

- [ ] 15. Variant chips
  - [ ] 15.1 Show variants for ambiguous movement families
  - [ ] 15.2 Au variants: regular, one-hand, no-hand
  - [ ] 15.3 Martelo variants: front/back leg and sideways/back landing
  - [ ] 15.4 Re-resolve and re-render after variant selection
  - [ ] 15.5 Prefer previous-exit stance when selecting a default variant

- [ ] 16. Phase 3 MVP verification
  - [ ] 16.1 Parser/alias tests
  - [ ] 16.2 Sequencia stance mismatch tests
  - [ ] 16.3 Stitched strip panel-count and segment-boundary tests
  - [ ] 16.4 Clip frame-count and deterministic-output tests
  - [ ] 16.5 Mirror toggle tests
  - [ ] 16.6 localStorage save/load tests

## Later, Not Phase 3 MVP

- [ ] 17. Stance-aware one-click fixes beyond first-pass suggestions
- [ ] 18. Side or 3/4 renderer for kicks and inversions
- [ ] 19. CP annotations for saved sequencias
- [ ] 20. BPM and rhythm playback controls
- [ ] 21. GIF/MP4 export
- [ ] 22. Pedagogical sequencia library
- [ ] 23. Whole-sequencia speed control
- [ ] 24. CondMDI/MDM offline quality layer after deterministic clips work
- [ ] 25. Accounts, hosted sharing, comments, collaboration
- [ ] 26. Roda/dialogue mode
