# Design Document - Capoeira Sequencia Beta MVP

> Agent note: this is part of an agent-neutral spec pack. Read `00-agent-brief.md` and `requirements.md` first; use this file for architecture and repo-shape decisions.

## 0. Overview

The beta MVP is a local TypeScript/SVG renderer for a capoeira movement universe. It validates shared pose atoms plus movement functions that reference them, resolves a requested movement into a render view, projects each pose atom into a front-facing view, and writes static SVG plus HTML preview files to disk. The camera is treated as if it is looking at the stick figure's face.

The current CLI still reads `content/movements/universe.json`. The Phase 2 authoring simplification has changed how that file is produced: pose anatomy lives in modular JSON files, movement composition lives in TypeScript recipes, and the universe JSON is generated as the runtime read model.

The Phase 2 design intentionally removes the v4 broad scope: no browser app, broad parser, relationship graph, Movement Studio, MediaPipe, WebM export, Rust/WASM, database, or ML runtime. Phase 3 may add the narrow Sequencia Notebook surface described below after the README glossary is complete.

## 1. Architecture

```text
content/movements/poses/*.json + src/authoring/movements/*.ts
        |
        v
authoring compiler
        |
        v
content/movements/universe.json
        |
        v
CLI entrypoint (src/cli.ts)
        |
        v
schema validation (src/domain/schema.ts)
        |
        v
3D -> 2D projection (src/render/project.ts)
        |
        v
SVG string generation (src/render/svgRenderer.ts)
        |
        v
static output directory
  - front-view SVG panels
  - front-view strip SVG
  - manifest.json
  - self-contained index.html viewer
```

### Runtime Boundaries

| Boundary | Responsibility |
| --- | --- |
| Pose JSON | Human-authored pose atom content: joints, body contacts, stance, angles, labels, and intrinsic pose metadata |
| Movement Recipes | Human-authored TypeScript movement composition: checkpoints, aliases, parity, support references, and movement-local optionality |
| Generated Content JSON | Runtime read model for pose atoms, movement functions, rhythm contracts, and lineage dialects |
| CLI | Parse arguments, read JSON, orchestrate validation, projection, rendering, and filesystem output |
| Domain core | TypeScript types, validation, pose interfaces, and movement resolution |
| Projection | Convert 3D canonical pose joints into normalized front-view 2D coordinates |
| Renderer | Convert projected canonical poses into SVG panels and strips |
| Static viewer | Generated `index.html` that references the emitted SVG files and can be opened directly |

## 2. Repository Layout

The beta implementation should stay small. The current package layout follows this shape:

```text
content/
  movements/
    poses/
      base.json
      au.json
      evasion.json
      kicks.json
    universe.json

src/
  authoring/
    types.ts
    defineMovement.ts
    compileUniverse.ts
    build-universe-cli.ts
    check-universe-fresh-cli.ts
    universeMetadata.ts
    movements/
  cli.ts
  domain/
    types.ts
    schema.ts
    mirror.ts
    sequencia.ts
  render/
    project.ts
    svgRenderer.ts

tests/
  au-json.test.ts
  cli.test.ts
  projection.test.ts
  renderer.test.ts
```

Do not add a monorepo, Hono server, browser-side loader, or `public/` source directory for Phase 2. The Phase 3 target is the Sequencia Notebook MVP after the README glossary is complete; browser code may be its delivery surface, but not a substitute for composition.

## 3. Domain Data Shape

### Domain Rule

Pose is the universal connector. Store each canonical body configuration once as a pose atom. Movements must reference those atoms by pose interface instead of embedding their own pose keyframes. A renderer may work with a resolved movement view, but persistent movement data must stay referential.

The generated universe JSON is referential runtime data. Humans should author pose anatomy in modular JSON files and movement composition in TypeScript recipes; the compiler emits the runtime `pose_interface`, inverse, mirror, transition, and pattern metadata.

### Capoeira Universe

`CapoeiraUniverse` is the beta aggregate root:

```typescript
type CapoeiraUniverse = {
  id: 'capoeira-beta-universe';
  pose_atoms: CanonicalPose[];
  movements: Movement[];
  sequences: Sequencia[];
  dialogues: Dialogue[];
  rhythms: Rhythm[];
  lineages: Lineage[];
};
```

### Movement

`Movement` is a reversible parameterized function over pose atoms:

```typescript
type Movement = {
  id: string;
  name: string;
  kind: 'reversible_pose_function' | 'cyclic_oscillation';
  parameters: MovementParameters;
  mirror_of?: MovementId;
  pose_interface: {
    entry: CanonicalPoseId;
    through: CanonicalPoseId[];
    exit: CanonicalPoseId;
  };
  inverse?: {
    id: string;
    pose_interface: PoseInterface;
  };
  rhythm_contract: RhythmId;
  lineage_dialect: LineageId;
  transitions?: Transition[];
};
```

The historical Phase 1 `au` movement referenced five pose atoms:

```text
CP1 -> CP2 -> CP3 -> CP4 -> CP1_STEP_EXIT
```

The Phase 2 Au refresh is additive, not a replacement. The current Au movement is a seven-CP strip:

```text
GINGA_RLB -> AU_CP2 -> AU_CP3 -> AU_CP4 -> AU_CP5 -> AU_CP6 -> GINGA_RLB
```

Ginga is different from Au. It is modeled as `kind: 'cyclic_oscillation'`, with `pose_interface.exit` equal to `pose_interface.entry` and `through` carrying the oscillation states. The current rendered Ginga strip intentionally preserves the legacy path `GINGA_RLB -> COCORINHA -> GINGA_LLB -> COCORINHA -> GINGA_RLB` for visual compatibility. The target future content path is right-leg-back -> upright `PARALELA` / `GINGA_BASE` -> left-leg-back. Cocorinha is a separate squat evasion and should not be the intentional Ginga connector long term.

### Pose Atom

Each pose atom contains:

- `id`: stable canonical ID.
- `label`: user-facing label.
- `role`: `start_exit`, `entry_tilt`, `inversion`, `exit_tilt`, or `step_exit`.
- `joints`: 15 named 3D points.
- `body`: ground/air contact metadata.
- `angles`: orientation and rotation metadata.
- `phase`: entrada/exit/momentum/rhythm notes.

### Transition

Transitions are beta metadata. They are not rendered as animation yet.

```typescript
type Transition = {
  id: string;
  from: CanonicalPoseId;
  to: CanonicalPoseId;
  description?: string;
  momentum?: 'creating' | 'maintaining' | 'recovering';
  rhythm_count?: number | null;
};
```

### Movement Composition Layers

- **Movement composition** is the higher-level activity/featureset: pattern language, user sketches/photos as authoring references, CP selection, movement selection, and sequencia assembly.
- A `Sequencia` is the concrete low-level domain object that composes movement refs when the previous movement's exit stance matches the next movement's entry stance under the active rhythm contract.
- A `Dialogue` pairs two sequencias through a shared `RodaState`.
- A `Rhythm` is the type contract that tells the domain which movement compositions are well-formed.
- A `Lineage` is a dialect over the same grammar, specializing timing and emphasis without replacing pose atoms.
- A `PatternLanguage` layer may sit upstream of canonical poses. It records the owner's abstract stick-figure algorithm: front/back hands and legs across the two ginga positions, arrows between pattern steps, named submovement references, and whether a movement exits in the same or opposite ginga-side state.

### Phase 2 Pattern-Language Layer

See `pattern-language.md` for the owner-authored notation. The design intent is:

```text
pattern steps over front/back limb relations
  -> optional pattern-language SVG render
  -> CP boundary decisions
  -> canonical pose atoms
  -> anatomical SVG strip
```

This is a modeling layer, not a parser. If implemented, keep the first version as explicit structured metadata and a small static SVG renderer. It should help translate the owner's abstract algorithm into CPs without replacing mestre-reviewed pose atoms.

For the current authoring model, TypeScript movement recipes are the composition layer. They should preserve the owner's pattern-language intent while deriving the expanded JSON fields required by the existing runtime.

Confirmed Phase 2 pattern corrections:

- Ginga CP2/middle step should become an upright `PARALELA` / `GINGA_BASE`, not Cocorinha, only as explicit content-quality work; current rendered compatibility still uses Cocorinha.
- Cocorinha remains its own movement and needs deliberate hand placement.
- Queixada should keep load/arc/impact/recovery mechanically ordered and avoid double-loading unless the owner explicitly keeps that pedagogy.
- Bênção chamber work should be a deliberate movement-content revision; do not silently insert the Meia Lua de Frente `MLF_CP3` leg-lift into the current five-CP Bênção row.
- `Step Fienta` is the current legacy slug, but user-facing text should migrate to `Step Finta`.
- Current remaining Phase 2 targets are the blank README glossary rows: four Martelo variants, Chapa, Armada, and two Meia Lua de Compasso variants.

## 4. Skeleton

The beta uses 15 joints:

```typescript
const JOINT_NAMES = [
  'head',
  'neck',
  'left_shoulder',
  'right_shoulder',
  'left_elbow',
  'right_elbow',
  'left_wrist',
  'right_wrist',
  'pelvis',
  'left_hip',
  'right_hip',
  'left_knee',
  'right_knee',
  'left_ankle',
  'right_ankle',
] as const;
```

Bone connections:

```text
head-neck
neck-left_shoulder
neck-right_shoulder
left_shoulder-left_elbow-left_wrist
right_shoulder-right_elbow-right_wrist
neck-pelvis
pelvis-left_hip-left_knee-left_ankle
pelvis-right_hip-right_knee-right_ankle
```

This is enough for readable stick figures and close to the user's OCR note. More joints can be added later only after the current Au strip and Phase 2 movement composition work.

## 5. Projection

Store joints as 3D `{ x, y, z }` in normalized movement space:

- `x`: left/right
- `y`: up/down
- `z`: depth, reserved for later camera work

Projection returns 2D `{ x, y }` points normalized to `[0, 1]` before SVG scaling.

Front view:

```text
project x -> screen x
project y -> screen y
```

The beta does not need camera calibration, perspective projection, or per-frame normalization. Use a stable bounding box across all resolved poses so the figure does not jump in scale between panels.

## 6. Rendering

Rendering is SVG-first:

- One `svg` per canonical pose panel.
- One `g` for bones.
- One `g` for joint markers.
- One text label per panel.
- One movement strip is a row of resolved CP panels: five for Phase 1 Au, seven for the Phase 2 Au refresh, and movement-specific counts after that.

Recommended defaults:

- White or warm off-white page background.
- Dark neutral stroke for bones.
- Slightly larger markers for grounded hands/feet if available from `body.ground_contacts`.
- Keep the style plain; the goal is readability, not illustration.

## 7. CLI Output And Static Viewing

The current beta does not run a local server. The CLI reads `content/movements/universe.json` from disk and writes a static output directory. Regenerate that JSON before rendering when pose content or movement recipes change.

Default command:

```bash
npm run cli -- au
```

Default output:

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

The user opens the generated `index.html` directly. Editing movement content should happen by changing modular pose JSON and/or TypeScript movement recipes, then regenerating the runtime universe JSON.

README-visible output artifacts are intentionally refreshed with a dedicated render command, separate from normal integration tests. Normal tests write to temp directories; committed README preview SVGs update only when the agent runs the README render target after movement CPs, output paths, or SVG rendering change.

Compatibility rule: architecture/refactor work must preserve existing rendered CP order, pose geometry, and README-visible figures unless an explicit movement-content task says otherwise.

### Phase 3 Sequencia Notebook Target

Phase 3 starts after the README glossary is complete. It should build the Sequencia Notebook MVP:

- free-text sequencia input with aliases and did-you-mean feedback
- stitched strip with stance trace
- loud/fixable stance mismatch messages
- deterministic 24fps mechanical clip playback
- localStorage saves
- whole-sequencia mirror toggle
- variant chips for ambiguous movement families

Do not turn Phase 3 into generic app productionization, accounts, hosted backend, broad parser work, or ML in-betweening.

## 8. Error Handling

Current beta errors are reported by the CLI:

- JSON read or parse failed
- schema validation failed
- missing canonical pose
- wrong canonical pose order
- missing joint
- projection/render failure

The top-level `.catch()` in `src/cli.ts` writes `Error: <message>` to stderr and exits with code 1. Browser-visible error display belongs to the Phase 3 Sequencia Notebook target.

## 9. Phase 2 Success Criteria

Phase 2 is successful when the implemented pose authoring simplification remains in use, a fresh local run can render every implemented movement, and the root `README.md` movement glossary has no blank rows from the active Phase 2 list. Each rendered row is generated from `content/movements/universe.json` and committed README artifacts are refreshed through `npm run render:readme`.

The Phase 1 Au-only five-panel target is historical context. The current Au row is the seven-panel ginga-entry/core-Au/ginga-exit strip.

## 10. Deferred Design

These are explicitly later:

- broad natural-language parser beyond Phase 3 MVP token normalization
- generic sequence editor outside the Sequencia Notebook MVP
- backend or account-backed save/load
- export
- audio/rhythm
- capture/video tooling
- pose editor
- ML assistance
- relationship graph
- Rust/WASM
- continuous animation
- additional movements
