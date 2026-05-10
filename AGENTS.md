# Agent Instructions

One-page prelude for agents landing on Capoeira Studio. Read this file
first. Do not pre-read `specs/README.md`, all of `specs/tasks.md`,
`specs/system-design.md`, or the glossary just to get oriented; this file
is the orientation layer. After this, load only the one task brief and the
one or two source files your task actually needs.

## Minimal Read Order

1. **This file** — orientation, vocabulary, CLIs, NO-GO list, done-checklist.
2. One brief: `authoring-new-movement`, `ingesting-pose-from-image`,
   `quality-fixing-existing-pose`, `working-on-renderer`, or
   `working-on-compiler`.
3. `specs/schema.md` — generated schema doc (ACI.7). Read only before editing
   pose atoms or recipes instead of opening `src/domain/schema.ts`.
4. The source file you are editing, and only that file. Don't grep the
   whole tree.
5. `specs/tasks.md` — read only the subsection for the task you are updating.
6. `specs/README.md`, `specs/system-design.md`, and glossary docs are
   lookup references, not default startup context.

`README.md` has the user-facing quickstart and glossary; the rendered
movement table lives there.

## Active Scope (as of Phase 2)

- **Active:** Agent Context Infrastructure (ACI), Visual Pose Ingest
  (VPI), and the remaining blank glossary rows that VPI unblocks.
- **Inactive — do not start without owner greenlight:** Phase 2.5
  (3D domain formalization), Phase 3 (sequencia notebook), Phase 4
  (kinesthetic authoring), Phase 5 (Rust/WASM kernel).
- **ML is allowed only in** `src/ingest/` (VPI authoring-time tooling).
  The IR, compiler, renderer, CLI, and `npm test` stay ML-free and
  deterministic.

## NO-GO Zones

- `.archive/docs/old-deprecated-v1*/`, `v1.5*/`, `v2*/`, `v3*/` —
  quarantined historical docs. Do not read, do not cite.
- `specs/archive/` — reference only. Read when a task explicitly
  points at it (e.g. `llm-authoring-handoff.md` §5.2/§5.10). Never edit.
- `content/movements/universe.json` — generated read model.
  Never hand-edit. Regenerate with `npm run author:build`.
- `dist/`, `node_modules/`, `output-movements/*/test-runs/` — build
  artifacts. Do not edit by hand.

## Action Vocabulary (closed set)

Authored checkpoints must use one of these 25 actions. Source of
truth: `ACTION_VOCABULARY` in `src/domain/types.ts`. Adding a new
action requires a type-level change — do not invent one in a recipe.

```
entry    : base_entry | paralela | opposite_base
setup    : finta | esquiva | evasion | cross_step | hand_entry | aerial_entry
load     : load | chamber | lift
peak     : arc_peak | one_hand_peak | aerial_peak | inversion
impact   : impact | follow_through
recovery : recovery | hand_exit | one_hand_exit | aerial_exit | recovery_step
exit     : base_exit
```

Phase order is strictly `entry → setup → load → peak → impact →
recovery → exit`. The compiler rejects out-of-order phases.

## Stance Catalog

`StanceId` is closed: `rlb | llb | cocorinha | esquiva_lado | transient`.
Only `rlb` and `llb` carry a `ginga_side` (`right_back` or `left_back`);
these are the two ginga resting states. `transient` means "mid-movement,
no ginga rest." Stance parity (`start_end_parity: 'same' | 'opposite'`)
is the composition contract between movements.

## Pose-Atom Family Index

Every authored atom lives in one of four files under
`content/movements/poses/`. Use `npm run author:list --scope=poses`
for the current canonical list; this index is a sighting aid only.

- `base.json` — ginga rest poses: `GINGA_RLB`, `GINGA_LLB`.
- `evasion.json` — feints and evasions: `PARALELA`, `COCORINHA`,
  `ESQUIVA_DE_LADO`, `STEP_FIENTA`, `STEP_FIENTA_BACK`.
- `au.json` — inversion family: `AU_CP2..AU_CP6`,
  `AU_DE_UMA_MAO_CP4/CP5`, `AU_SEM_MAO_CP3/CP4/CP5`.
- `kicks.json` — kick checkpoints: `STANDING_PARALLEL_PRE_KICK`,
  `CHAMBER_LEFT_KNEE_FORWARD`, `MLF_CP4/CP5`,
  `EXTENDED_LEFT_LEG_FOLLOW_THROUGH`, `CROSS_STEP_RIGHT_TO_LEFT`,
  `LINEAR_PUSH_KICK_IMPACT`, `LINEAR_PUSH_KICK_LANDING`,
  `KICK_IMPACT_HORIZONTAL_ARC`, `KICK_PEAK_HORIZONTAL_ARC`,
  `KICK_LOAD_OPPOSITE_HIP`.

Authored movement recipes live in `src/authoring/movements/*.ts`:
`au`, `au_de_uma_mao`, `au_sem_mao`, `beija_flor`, `bencao`,
`cocorinha`, `esquiva_de_lado`, `ginga`, `ginga_cocorinha`,
`meia_lua_de_frente`, `queixada`, `step_fienta`,
`step_fienta_step_forward`. The compiler auto-generates a `_left`
mirror for every base movement — do not author `*_left.ts` files.

## Query CLIs (use these, not `grep universe.json`)

```bash
npm run author:list -- --scope=poses --json                   # all pose atoms
npm run author:list -- --scope=movements --json               # all movements
npm run author:list -- --scope=poses --filter stance=rlb      # filter
npm run author:list -- --scope=poses --filter role=kick_peak
npm run author:list -- --scope=poses --filter family=au

npm run author:describe -- GINGA_RLB                          # pose card
npm run author:describe -- au                                 # movement card
npm run author:storyboard au                                  # checkpoint table
npm run author:preview STEP_FIENTA output-movements/tmp.svg   # preview one pose
```

`author:describe` output is ≤2 KB JSON by design — it's the LLM-friendly
surface. Read it before opening the raw JSON or the recipe.

## Before Claiming Done — Verification

For source, content, compiler, renderer, CLI, schema, or generated-artifact
changes, run the full loop:

1. `npm run author:build` — regenerates `content/movements/universe.json`.
2. `npm test` — runs unit/integration tests, freshness checks, and README
   artifact checks.
3. `git diff --stat output-movements/` — **must be empty** unless the task
   intentionally changed rendered output.

For docs/Markdown-only guidance changes, do **not** run the build/test loop
just to prove prose. Review the diff and update `specs/tasks.md` checkboxes
when the task itself is documentation/configuration. If README-visible strips
should change, run `npm run render:readme`.

## Compiler & Validator Summary (just enough to debug)

`src/authoring/compileUniverse.ts` runs, in order:
`assertUniqueIds` → `validateRecipeShape` → compile normal recipes →
compile variants → compile explicit mirrors → auto-generate `_left`
mirrors → `parseCapoeiraUniverseJson` (schema) →
`validateTechniqueGrammar` (parity, ground contacts, kick phase order,
queixada double-load, global-optionality ban).

Global optionality (`markers.kind === 'optional'` on a pose atom) is
forbidden. Optionality is movement-local — declare it on the recipe
checkpoint, not the atom.

## Rules Recap

1. `content/movements/universe.json` is generated — never hand-edit.
2. Don't change rendered figures during refactors.
3. Run `npm test` before claiming completion only for source/content/runtime
   changes, not docs-only edits.
4. Update `specs/system-design.md` when architecture changes.
5. Stay in active Phase 2 scope unless the owner greenlights otherwise.
6. Every README-glossary movement needs an English translation + cultural
   note in `MOVEMENT_META` (in `scripts/render-readme.mjs`). The renderer
   throws if a row is missing meta, so `npm test` will fail — this is how
   we keep the glossary from silently drifting. See
   `specs/agents/authoring-new-movement.md` Done Checklist.
