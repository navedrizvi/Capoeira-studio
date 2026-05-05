# Pose Authoring Simplification - Phase 2

> Audience: implementation agents who should make pose authoring easier before Phase 3.
> Authority: this is the Phase 2 authoring architecture target. It updates the older "hand-authored universe JSON" wording without changing the CLI renderer contract.
> Scope: local TypeScript/filesystem authoring only. No browser UI, parser, LLM provider, animation, MediaPipe, database, Rust/WASM, or Movement Studio.

## Implementation Status

This architecture has been implemented in the repo. Current human authoring sources are:

- anatomical pose atoms in `content/movements/poses/*.json`
- movement recipes in `src/authoring/movements/*.ts`
- compiler/domain tooling in `src/authoring/`
- generated read model at `content/movements/universe.json`

The implementation deliberately preserves current rendered movement content unless a separate owner-approved content task says to change it. In particular, current `ginga` still renders through Cocorinha for visual compatibility, and current `bencao` remains a five-CP strip without inserting `MLF_CP3`. Future quality-gate fixes to those figures must be explicit movement-content work.

## Where This Doc Stops Being The Authority

This spec is the authority for the authoring split that already shipped. It is **historical** for the parts of the architecture that are now implemented (modular pose JSON, recipe DSL, derived inverse/transitions/mirror/pattern, compiler/freshness check, technique grammar policies).

The forward target — closing the action vocabulary, anatomical pose-atom renames, deterministic pose-modifier grammar, corporeal `description` blocks, per-pose preview rendering, and movement storyboard exporters — lives in `llm-authoring-handoff.md`. Read that doc first for any new authoring-architecture work.

The two specs do not conflict. This one says "the authoring split is the right shape." The handoff says "the next move on top of that shape is to make the recipe layer a real pattern language so LLM-assisted authoring becomes safe." Both are true.

## Goal

Humans should be able to author capoeira movement truth at the level they think in:

```text
start in right-leg-back ginga
load / finta / esquiva / chamber
arc / impact / recovery
exit in right-leg-back or left-leg-back ginga
```

They should not have to hand-maintain:

- expanded `pose_interface.entry/through/exit` arrays
- inverse pose arrays
- mirrored movement pose arrays
- transition IDs and adjacent `from`/`to` pairs
- rhythm counts that only count the current sequence order
- duplicate pattern steps that restate the movement sequence
- pose-level optional markers that actually mean "this checkpoint is optional in this movement"
- a 3000-line JSON file where movement-local CP ordinals and global pose IDs drift apart

The Phase 2 authoring pipeline is:

```text
modular pose JSON files
  + TypeScript movement recipes
  -> authoring compiler
  -> generated content/movements/universe.json
  -> existing TypeScript validation
  -> existing SVG projection/rendering
  -> existing README artifacts
```

`content/movements/universe.json` remains the runtime read model consumed by the current CLI. Humans should treat it as generated output, not as the primary authoring surface.

## Why This Exists

The correction commit `b7424e0524e41f9f3f70e05def6c84d9c486f596` exposed the authoring problem.

The human commands were simple:

1. "remove cp2 from queixada. no right leg step in"
2. "cp5 in meia lua de frente should not be optional"

The implementation had to know and edit far too much:

- Queixada's human "CP2" was the global pose atom `STEP_FIENTA`, not a movement-local checkpoint object.
- Removing one Queixada checkpoint required editing the forward `pose_interface`, inverse `pose_interface`, transition chain, rhythm counts, pattern steps, mirrored movement stub, expected pose-order tests, sequencia counts, rendered manifest, and rendered SVG strip.
- "MLF CP5" meant the fifth rendered checkpoint in the movement strip, but the global pose atom was `MLF_CP6`.
- Requiredness was encoded as a global pose marker on `MLF_CP6`, even though optionality is movement-local. A pose atom can be required in one movement and optional in another.

That is a domain modeling smell: the runtime read model is being used as the authoring model.

## Domain Diagnosis

### Current Strong Parts

Keep these:

- Top-level `CanonicalPose` atoms are the right anatomical content primitive.
- `Movement` as a pose-interface function is the right runtime contract.
- `Stance` on poses is the right composition connector.
- `resolveMovement`, runtime mirror support, `resolveSequencia`, projection, SVG rendering, and README artifact generation are useful and should survive this change.
- The owner's pattern language belongs upstream of canonical pose authoring.

### Current Pain

Change these:

- `content/movements/universe.json` mixes anatomical pose data, movement composition, expansion artifacts, and generated bookkeeping.
- Global pose IDs like `MLF_CP6` are leaking into user-facing movement CP language like "CP5".
- Inverse and mirror order are derived facts, but they are authored.
- Transition pairs are derived from the movement order, but they are authored.
- Pattern steps often duplicate the same order as `pose_interface`.
- Pose markers are global, but optional/required status is usually movement-local.
- Tests duplicate expected order maps instead of reading the authoring declaration.

## DDD Vocabulary

Use this language in code and docs:

| Term | Meaning | Persistence |
| --- | --- | --- |
| `PoseAtom` / `CanonicalPose` | A named anatomical body configuration: joints, body contacts, stance, angles, and default label. | Modular JSON content. |
| `MovementRecipe` | The human-authored movement algorithm: start stance, ordered checkpoints, exit stance, pattern notes, aliases, and composition semantics. | TypeScript source. |
| `MovementCheckpoint` | A movement-local ordered beat. It references a pose atom and says what action that beat performs. | TypeScript source. |
| `MovementBoundary` | Entry or exit checkpoint, usually a ginga stance. | TypeScript source. |
| `MovementCompiler` | A domain service that expands recipes into runtime `Movement` records. | TypeScript implementation. |
| `UniverseReadModel` | Generated `CapoeiraUniverse` JSON used by validation/rendering. | Generated JSON artifact. |
| `TechniqueGrammarPolicy` | Validator that checks capoeira action order, stance parity, grounding, and role sequences. | TypeScript implementation/tests. |

Capoeira movement checkpoint names should describe corporeal action, not only CP numbers:

- `base_entry`
- `paralela`
- `finta`
- `esquiva`
- `cross_step`
- `load`
- `chamber`
- `lift`
- `arc_peak`
- `impact`
- `follow_through`
- `recovery`
- `base_exit`

Use CP ordinals only as generated display labels.

## Target Files

Current source shape:

```text
content/
  movements/
    poses/
      base.json
      au.json
      evasion.json
      kicks.json
    universe.json              # generated read model; keep committed for CLI/README

src/
  authoring/
    types.ts
    defineMovement.ts
    compileUniverse.ts
    build-universe-cli.ts
    check-universe-fresh-cli.ts
    universeMetadata.ts
    movements/
      au.ts
      au_de_uma_mao.ts
      au_sem_mao.ts
      ginga.ts
      cocorinha.ts
      esquiva_de_lado.ts
      step_fienta.ts
      meia_lua_de_frente.ts
      queixada.ts
      queixada_left.ts
      bencao.ts
```

Do not move the renderer, projector, schema parser, or CLI into `src/authoring`. The authoring compiler is Node/filesystem tooling that generates the existing runtime JSON.

## Pose JSON Contract

Modular pose JSON files contain pose content only:

```json
{
  "pose_atoms": [
    {
      "id": "GINGA_RLB",
      "label": "Ginga (right leg back)",
      "role": "ginga_stance",
      "stance": { "id": "rlb", "ginga_side": "right_back" },
      "joints": {},
      "body": {},
      "angles": {},
      "phase": {}
    }
  ]
}
```

Allowed in pose JSON:

- `id`
- `derived_from`
- `label`
- `role`
- `stance`
- `joints`
- `body`
- `angles`
- `phase`
- intrinsic `markers` only when the marker is true for every movement that uses the pose

Not allowed in pose JSON:

- movement order
- inverse order
- mirror order
- transition IDs
- rhythm counts
- movement-local required/optional status
- movement-local labels
- movement-local pattern steps

If a pose is optional only in one movement, that optionality belongs in the movement recipe, not in the pose atom.

## Movement Recipe Contract

Movement composition should be authored in TypeScript. Prefer plain object literals over a clever fluent DSL.

Current recipe shape:

```ts
import { defineMovement } from '../defineMovement.js';

export default defineMovement({
  id: 'meia_lua_de_frente',
  name: 'Meia Lua de Frente',
  kind: 'reversible_pose_function',
  parameters: { direction: 'left_to_right', view: 'front' },
  rhythm_contract: 'beta_even_7',
  lineage_dialect: 'neutral_beta',
  aliases: ['mia lua frent'],
  start_end_parity: 'same',
  sequence: [
    { pose: 'GINGA_RLB', action: 'base_entry', stance: 'rlb' },
    { pose: 'MLF_CP2', action: 'load', required: true },
    { pose: 'MLF_CP4', action: 'arc_peak', required: true },
    { pose: 'MLF_CP3', action: 'lift', required: true },
    { pose: 'MLF_CP6', action: 'follow_through', required: true },
    { pose: 'MLF_CP5', action: 'recovery', required: true },
    { pose: 'GINGA_RLB', action: 'base_exit', stance: 'rlb' },
  ],
});
```

For Queixada, the one-line human edit should look like deleting one checkpoint:

```ts
export default defineMovement({
  id: 'queixada',
  name: 'Queixada',
  kind: 'reversible_pose_function',
  parameters: { direction: 'left_to_right', view: 'front' },
  rhythm_contract: 'beta_even_7',
  lineage_dialect: 'neutral_beta',
  aliases: ['quesada', 'Quesada'],
  start_end_parity: 'opposite',
  sequence: [
    { pose: 'GINGA_RLB', action: 'base_entry', stance: 'rlb' },
    { pose: 'ESQUIVA_DE_LADO', action: 'esquiva', movement_ref: 'esquiva_de_lado' },
    { pose: 'Q_CP3', action: 'cross_step' },
    { pose: 'Q_LOAD', action: 'load' },
    { pose: 'Q_IMPACT', action: 'impact' },
    { pose: 'Q_CP4', action: 'arc_peak' },
    { pose: 'GINGA_LLB', action: 'base_exit', stance: 'llb' },
  ],
});
```

That recipe should compile the forward movement, inverse movement, transitions, pattern metadata, and any mirror stubs. No one should separately edit six JSON locations.

### Required Fields

`MovementRecipe` must include:

- `id`
- `name`
- `kind`
- `parameters`
- `rhythm_contract`
- `lineage_dialect`
- `start_end_parity`
- `sequence`

Each `MovementCheckpoint` must include:

- `pose`
- `action`

Each checkpoint may include:

- `required` (defaults to `true`)
- `stance` when the checkpoint is a stance boundary or stance-bearing abstract step
- `movement_ref`
- `canonical_pose_ref` override for pattern projection
- `pattern` when a checkpoint should appear in generated `MovementPattern.steps`
- `transition` metadata such as `description`, `momentum`, or explicit `rhythm_count`
- `markers` for movement-local rendering annotations
- `label` when the movement needs to override the pose label
- `notes`
- `teaching_exception` for owner-approved departures from a generic technique grammar policy

Do not require authors to write `entry`, `through`, `exit`, `inverse`, or transition pair IDs.

## Compiler Rules

The compiler expands a `MovementRecipe` into a runtime `Movement`.

### Pose Interface

Given:

```ts
sequence = [cp1, cp2, cp3, cp4]
```

Emit:

```ts
pose_interface = {
  entry: cp1.pose,
  through: [cp2.pose, cp3.pose],
  exit: cp4.pose,
}
```

### Inverse

For `reversible_pose_function`, generate the inverse by reversing the sequence unless the recipe explicitly opts out with a documented reason.

Given:

```text
GINGA_RLB -> ESQUIVA_DE_LADO -> Q_CP3 -> GINGA_LLB
```

Emit:

```text
GINGA_LLB -> Q_CP3 -> ESQUIVA_DE_LADO -> GINGA_RLB
```

The compiler owns inverse IDs. Use `${movementId}_inverse` unless the existing JSON has a compatibility reason to preserve another id.

### Cyclic Oscillation

For `cyclic_oscillation`, require the first and last sequence pose to match. Future Ginga content work may pass through `GINGA_BASE` / `PARALELA`, then the opposite ginga stance, then the base again, but its exit should remain equal to entry for the current cyclic runtime contract.

Current compatibility note: the rendered `ginga` recipe intentionally remains `GINGA_RLB -> COCORINHA -> GINGA_LLB -> COCORINHA -> GINGA_RLB`. Do not change that sequence or the Ginga stance coordinates as part of authoring compiler work.

### Transitions

Generate one transition per adjacent pair:

```ts
id: `${movementId}_t${index + 1}`
from: sequence[index].pose
to: sequence[index + 1].pose
rhythm_count: sequence[index + 1].transition?.rhythm_count ?? index + 1
```

Copy checkpoint transition metadata where supplied. Do not make authors type adjacent `from`/`to` pairs.

### Mirror Movements

Mirrored movements should be recipe declarations with only the information that is truly human-authored:

```ts
export default defineMirrorMovement({
  id: 'queixada_left',
  name: 'Queixada (left)',
  mirror_of: 'queixada',
});
```

The compiler should derive mirrored direction, mirrored pose ids, and mirrored pose interface fields. Runtime `resolveMovement` may continue to build mirrored pose atoms dynamically.

### Pattern Metadata

The compiler should generate `Movement.pattern` from recipe fields:

- `owner_aliases` from `aliases`
- `start_end_parity` from `start_end_parity`
- `steps` from checkpoints that have `movement_ref`, `canonical_pose_ref`, `stance`, or explicit `pattern: true`

Do not duplicate a second hand-authored movement order just to keep pattern metadata in sync. If an abstract pattern has fewer steps than the anatomical sequence, make that explicit with `pattern_steps` in the recipe and keep those steps short.

### Movement-Local Optionality

`required` defaults to `true`.

Optionality is movement-local. It should not be stored as a global pose marker unless the pose itself is intrinsically optional everywhere.

The compiler should emit movement-local checkpoint annotations in the generated read model, or the resolver should overlay movement-local markers onto resolved pose instances. This prevents the MLF bug where rendered "CP5" was made optional by tagging the global pose atom `MLF_CP6`.

Target runtime addition:

```ts
type MovementCheckpointAnnotation = {
  ordinal: number;
  pose: CanonicalPoseId;
  action: MovementAction;
  required: boolean;
  markers: PoseMarker[];
  movement_ref?: MovementId;
};

type Movement = {
  // existing fields...
  checkpoint_annotations?: MovementCheckpointAnnotation[];
};
```

`resolveMovement` should use `ordinal` when applying movement-local markers because the same pose atom can appear twice in one sequence, such as `GINGA_RLB` entry and exit.

## Technique Grammar Policies

Add authoring-time validators before compiling JSON. These are not aesthetic checks; they protect capoeira truth.

### Generic Policies

- A recipe sequence must have at least entry and exit checkpoints.
- Every checkpoint pose must exist in the pose catalog.
- `start_end_parity: 'same'` requires the entry and exit stances to match.
- `start_end_parity: 'opposite'` requires entry and exit ginga sides to differ.
- `required: false` must include a short reason.
- A movement-local CP ordinal must never be inferred from the global pose id suffix.
- Generated transitions must exactly match adjacent sequence pairs.
- Generated inverse order must be the reverse of the forward sequence.
- Mirrored movement recipes must not author their own sequence.

### Ground Contact Policies

For every pose atom:

- If a foot is in `body.ground_contacts`, that ankle's `y` value should be within a small tolerance of the lowest grounded foot in that pose.
- If both feet are grounded, their ankle `y` values should be close enough that the rendered figure does not show one "grounded" foot floating near the hip.
- Ginga base stances should be athletic: ankle width should be meaningfully wider than shoulder width.
- Cocorinha should choose either ground-support hands or guarda hands; do not leave hands floating without intent.

These policies should catch new pose-art regressions where a foot is marked grounded while its ankle coordinate is far above the other grounded foot. They must also support documented legacy compatibility exceptions for current rendered rows, especially `GINGA_RLB` / `GINGA_LLB`, until the owner explicitly approves a Ginga figure revision.

### Kick Order Policies

Use action ordering rather than global CP numbers.

Minimum order for front crescent / Meia Lua de Frente:

```text
base_entry -> load -> lift -> arc_peak -> follow_through -> recovery -> base_exit
```

Minimum order for Queixada:

```text
base_entry -> load/cross_step/esquiva -> arc_peak -> impact -> recovery/base_exit
```

Do not place an impact before the arc/peak unless the recipe names that later checkpoint as `recovery_arc` or carries an explicit owner-approved exception.

Future minimum order for Bencao before it is shareable:

```text
base_entry -> load -> chamber -> impact -> recovery -> base_exit
```

Current compatibility note: `bencao` renders five CPs today. Do not silently add the Meia Lua de Frente leg-lift/chamber pose `MLF_CP3` to that recipe to satisfy this future quality gate; author a deliberate Bênção chamber pose/content revision when the owner asks for it.

Minimum future order for Martelo:

```text
base_entry -> chamber -> pivot -> extension/impact -> landing -> base_exit
```

Minimum future order for Armada:

```text
base_entry -> turn/load -> spot/guard -> kick_arc/impact -> recovery -> opposite_base_exit
```

Minimum future order for Meia Lua de Compasso:

```text
base_entry -> fold/plant -> compass_load -> leg_arc/impact -> recovery -> opposite_base_exit
```

These are coarse policies. They should fail obvious regressions and leave stylistic details to owner review.

### Double-Load Policy

A parent kick recipe should not include two setup actions that teach the same body load unless the recipe declares an owner-approved teaching variant.

Example: Queixada should not silently include both `STEP_FIENTA` and `ESQUIVA_DE_LADO` as sequential setup beats if the owner asked to remove the right-leg step-in. If a recipe includes both a support movement reference and a raw setup pose, require:

```ts
teaching_exception: 'Owner approved double-load Queixada setup on YYYY-MM-DD'
```

## Current Commands

Package scripts:

```json
{
  "author:build": "npm run build --silent && node dist/src/authoring/build-universe-cli.js",
  "author:check": "npm run build --silent && node dist/src/authoring/check-universe-fresh-cli.js",
  "test:pure": "npm run build && node --test dist/tests",
  "test": "npm run test:pure && npm run author:check && npm run check:artifacts-fresh"
}
```

If the exact script names change, update this spec and `package.json` together. The important contract is: generated universe JSON freshness must be checked in CI/local tests.

## Tests To Maintain Or Extend

### Authoring Compiler Tests

Compiler tests should compile recipes and assert:

- generated `pose_interface` equals recipe sequence expansion
- generated inverse is the reverse sequence
- generated transitions match adjacent pairs
- generated pattern steps reference valid movements and poses
- generated mirror stubs do not require authored mirror arrays
- movement-local checkpoint annotations preserve `required` and `markers`

### Regression Tests For The Two Pain Commands

Add tests that make the exact user corrections cheap and guarded:

1. Queixada recipe should not contain `STEP_FIENTA` unless an owner-approved teaching exception is present.
2. Queixada generated forward order, inverse order, transitions, and `queixada_left` mirror order should all omit `STEP_FIENTA`.
3. Meia Lua de Frente rendered ordinal CP5 should be required by the recipe.
4. No pose atom should carry `optional` just because one movement might treat that checkpoint as optional.

### Replace Duplicated Expected Order Maps

The current `EXPECTED_MOVEMENT_POSE_ORDERS` style test is useful but should not be a second source of truth. Generate expected movement orders from recipes or from the compiler output, then assert runtime resolution matches the generated order.

### Generated Artifact Freshness

Add a test or script that fails when:

- modular pose JSON + TS recipes generate a different `content/movements/universe.json` than the committed file
- `npm run render:readme` changes `README.md` or `output-movements`

## Historical Migration Plan

This plan describes how the implemented authoring refactor was intended to land. Keep it as historical context and as guidance for similarly small future refactors. New work should start from the current implemented source shape above, not from the old hand-authored universe JSON model.

### PR 1 - Authoring Scaffolding, No Behavior Change

- Add `src/authoring/types.ts`.
- Add `defineMovement`, `defineMirrorMovement`, and `compileUniverse`.
- Add one or two tiny fixture recipes inside tests only.
- Do not touch current movement content yet.
- Verify `npm test`.

### PR 2 - Modular Pose JSON, Generated Universe Matches Current Output

- Split current `pose_atoms` into modular JSON files under `content/movements/poses/`.
- Add the build CLI that reads pose files and still combines them with the existing movement JSON.
- Generated `content/movements/universe.json` must be byte-stable or semantically stable with formatted JSON.
- Add `author:build` and `author:check`.
- Verify generated JSON validates with the existing schema.

### PR 3 - Move One Simple Movement Recipe

- Migrate `cocorinha` or `esquiva_de_lado` first.
- Generate its `pose_interface`, inverse, transitions, and pattern metadata.
- Keep runtime output identical.
- Add compiler tests for generated order and transitions.

### PR 4 - Move Ginga And Support Movements

- Migrate `ginga`, `step_fienta`, and `esquiva_de_lado`.
- Keep this PR focused on authoring architecture unless it intentionally also fixes Ginga base/paralela per the quality gate.
- Do not add Phase 3 features.

### PR 5 - Move Kick Recipes And Add Technique Grammar Policies

- Migrate `meia_lua_de_frente`, `queixada`, and `bencao`.
- Add kick order policy tests.
- Add the exact regression tests for "Queixada has no right-leg step-in" and "MLF rendered CP5 is required".
- Do not start Martelo/Armada/Chapa/Compasso until these policies exist.

### PR 6 - Migrate Au Family

- Migrate `au`, `au_de_uma_mao`, and `au_sem_mao`.
- Validate hand contact differences stay intact.
- Keep existing README artifacts stable except for intentional generated formatting.

### PR 7 - Use The New Authoring Surface For Remaining Phase 2 Rows

- Add Martelo variants, Chapa, Armada, and Meia Lua de Compasso variants using recipes.
- Avoid returning to manual expanded JSON authoring.
- Update README artifacts through the existing render command.

## Acceptance Criteria

This simplification is complete when:

- A human can remove a movement checkpoint by deleting one checkpoint object from one movement recipe.
- A human can make a checkpoint required/optional by changing one field on one movement-local checkpoint.
- Authors never manually maintain inverse arrays, mirror arrays, or transition `from`/`to` pairs.
- Pose anatomy lives in modular JSON files.
- Movement composition lives in TypeScript recipes.
- `content/movements/universe.json` is generated, committed, validated, and still consumed by the existing CLI.
- `npm test` verifies generated universe freshness and README artifact freshness.
- The two correction commands from commit `b7424e0524e41f9f3f70e05def6c84d9c486f596` are covered by tests and no longer require broad manual edits.

## Non-Goals

Do not use this work to add:

- browser UI
- animation
- parser or LLM provider
- MediaPipe/video capture
- Movement Studio
- database/auth/backend
- Rust/WASM
- broad glossary expansion beyond the explicit Phase 2 list

This is an authoring compiler and domain-language cleanup, not a product-surface expansion.
