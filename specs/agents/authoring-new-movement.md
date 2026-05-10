Use this brief only when the task is to author one movement recipe from existing pose atoms; do not use it for pose-coordinate ingest, renderer work, or compiler changes.

# Authoring New Movement

## One Task

Create or revise one recipe under `src/authoring/movements/<movement_id>.ts`, and register it in `src/authoring/movements/index.ts` only when the movement is new. This brief assumes the needed pose atoms already exist. For blank glossary rows that require new anatomy, use `ingesting-pose-from-image.md` first; do not hand-place new kick coordinates from prose.

## Query First

Use the authoring CLIs instead of opening generated JSON:

```bash
npm run author:list -- --scope=poses --json
npm run author:list -- --scope=movements --json
npm run author:describe -- <POSE_ID_OR_MOVEMENT_ID>
npm run author:storyboard <movement_id>
npm run author:preview <POSE_ID> output-movements/tmp.svg
```

Read `specs/schema.md` before editing a recipe if field shape is unclear. Read one existing recipe in the same family, usually `au.ts` for inversion, `bencao.ts` or `queixada.ts` for kicks, `ginga.ts` for cyclic movement, or `step_fienta.ts` for contextual evasions.

## Recipe Shape

Most authored movements use `defineMovementOverGinga`:

```ts
import { defineMovementOverGinga } from '../defineMovement.js';

export default defineMovementOverGinga({
  id: 'example',
  name: 'Example',
  kind: 'reversible_pose_function',
  parameters: { direction: 'left_to_right', view: 'front' },
  rhythm_contract: 'beta_even_7',
  lineage_dialect: 'neutral_beta',
  aliases: ['Example'],
  start_end_parity: 'same',
  description: {
    intent: 'One corporeal sentence describing what the body does.',
    family: 'example',
    landing_intent: 'same_side',
    aliases_extended: ['example'],
  },
  middle: [
    { pose: 'STANDING_PARALLEL_PRE_KICK', action: 'load' },
    { pose: 'LINEAR_PUSH_KICK_IMPACT', action: 'impact' },
    { pose: 'LINEAR_PUSH_KICK_LANDING', action: 'recovery' },
  ],
});
```

The helper injects `GINGA_RLB` with `base_entry` and exits to `GINGA_RLB` for `start_end_parity: 'same'`, or `GINGA_LLB` for `'opposite'`. Use raw `defineMovement` only for cyclic recipes such as ginga where the full sequence is the point. `_left` mirrors are auto-generated for base movements, so do not author `*_left.ts`.

## Vocabulary

Checkpoint actions are closed. Pick one action whose phase matches the body moment:

```text
entry    : base_entry | paralela | opposite_base
setup    : finta | esquiva | evasion | cross_step | hand_entry | aerial_entry
load     : load | chamber | lift
peak     : arc_peak | one_hand_peak | aerial_peak | inversion
impact   : impact | follow_through
recovery : recovery | hand_exit | one_hand_exit | aerial_exit | recovery_step
exit     : base_exit
```

Phase order is strict: `entry -> setup -> load -> peak -> impact -> recovery -> exit`. Do not invent a verb. New verbs require a domain type change and are not part of ordinary movement authoring.

Stances are closed: `rlb`, `llb`, `cocorinha`, `esquiva_lado`, `transient`. `start_end_parity` is the composition contract: `same` returns to the same ginga side, `opposite` returns to the other side.

## Atom Cheat Sheet

Use `author:list` for the canonical list, but this is the current family map:

- Ginga/base: `GINGA_RLB`, `GINGA_LLB`.
- Evasion/feint: `PARALELA`, `COCORINHA`, `ESQUIVA_DE_LADO`, `STEP_FIENTA`, `STEP_FIENTA_BACK`.
- Au family: `AU_CP2`, `AU_CP3`, `AU_CP4`, `AU_CP5`, `AU_CP6`, `AU_DE_UMA_MAO_CP4`, `AU_DE_UMA_MAO_CP5`, `AU_SEM_MAO_CP3`, `AU_SEM_MAO_CP4`, `AU_SEM_MAO_CP5`.
- Kicks: `STANDING_PARALLEL_PRE_KICK`, `CHAMBER_LEFT_KNEE_FORWARD`, `MLF_CP4`, `MLF_CP5`, `EXTENDED_LEFT_LEG_FOLLOW_THROUGH`, `CROSS_STEP_RIGHT_TO_LEFT`, `LINEAR_PUSH_KICK_IMPACT`, `LINEAR_PUSH_KICK_LANDING`, `KICK_IMPACT_HORIZONTAL_ARC`, `KICK_PEAK_HORIZONTAL_ARC`, `KICK_LOAD_OPPOSITE_HIP`.

Before selecting an atom, run `npm run author:describe -- <POSE_ID>` and read the corporeal description. Similar labels can carry different roles or weight.

## Transitions And Arrows

`checkpoint.transition` describes motion arriving at that checkpoint from the previous one. The renderer draws that motion on the previous panel. To show an arrow on CP3, put `transition.motion` on CP4.

Common motion shapes:

```ts
{ kind: 'lateral', direction: 'right' }
{ kind: 'spin', direction: 'clockwise' }
{ kind: 'limb_arc', limb: 'left_leg', direction: 'counter_clockwise', arc_position: 45 }
{ kind: 'linear', angle_degrees: 30, limb: 'left_leg' }
```

Use `display_motion: 'suppress'` only when the semantic motion should remain but the panel arrow is misleading.

## Validation Surface

`npm run author:build` runs the compiler and regenerates `content/movements/universe.json`. It checks:

- unique movement and pose ids;
- every checkpoint pose exists;
- every action is in `ACTION_VOCABULARY`;
- optional checkpoints include `optional_reason`;
- cyclic recipes exit through the same pose atom they enter;
- declared parity matches entry and exit stances;
- ground-contact and ginga-width constraints;
- kick phase order plus movement-specific checks for `meia_lua_de_frente`, `queixada`, and `bencao`;
- no global optional markers on pose atoms;
- every atom has a description block or explicit `description: null`.

`npm test` also freshness-checks `universe.json`, README render artifacts, and `specs/schema.md`.

## Done Checklist

1. Add or edit the movement recipe.
2. Register a new base movement in `src/authoring/movements/index.ts`.
3. **Add a glossary entry.** If this movement will appear in the root
   `README.md` glossary (either as a rendered row in `README_RENDER_ROWS`
   or as a TODO row in `README_TODO_ROWS` inside
   `scripts/render-readme.mjs`), also add a `MOVEMENT_META` entry for it
   in the same file with two fields:
   - `translation`: short abstract/philosophical English phrase for the
     table's Meaning column (plain text, no markdown or pipes).
   - `note`: 1–3 sentence capoeira-cultural/historical blurb used in the
     "Cultural Notes" subsection below the tables.
   The renderer throws on missing meta; this is enforced, not optional.
4. If adding a VPI-captured atom, copy from the proposal's
   `<POSE_ID>.commit.json` and preserve its `provenance` block; missing
   provenance silently defaults to `hand_authored`.
5. Run `npm run author:storyboard <movement_id>` and confirm checkpoint order, phases, and transitions.
6. Run `npm run author:build`.
7. Run `npm test`.
8. Run `git diff --stat output-movements/`; it should be empty unless this task intentionally changes rendered README-visible output.
9. If README-visible output should change, run `npm run render:readme`.
