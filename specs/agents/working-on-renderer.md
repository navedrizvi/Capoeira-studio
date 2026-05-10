Use this brief only when the task is to change projection or SVG rendering code; do not use it for movement-authoring, ingest, or compiler validation work.

# Working On Renderer

## One Task

Edit renderer-facing code, usually `src/domain/projection.ts`, `src/render/project.ts`, or `src/render/svgRenderer.ts`. The compatibility surface is rendered SVG. Refactors must keep existing renders unchanged unless the task explicitly says it is a render fix.

## Pipeline Position

The renderer is a deterministic back-end:

```text
committed universe.json -> parse schema -> resolve movement -> project 3D to 2D -> emit SVG
```

It must not import authoring recipes, pose JSON source files, VPI/capture code, ML providers, or external services. It consumes resolved `CanonicalPose` and `ResolvedMovement` data from the domain layer.

`src/render/project.ts` currently re-exports `src/domain/projection.ts`. The projection math lives in the domain so future kernels can share it.

## Bone Connectivity

The skeleton is the 15-joint canonical body in `src/domain/types.ts`:

```text
head -> neck
neck -> left_shoulder
neck -> right_shoulder
left_shoulder -> left_elbow -> left_wrist
right_shoulder -> right_elbow -> right_wrist
neck -> pelvis
pelvis -> left_hip -> left_knee -> left_ankle
pelvis -> right_hip -> right_knee -> right_ankle
```

SVG styling in `svgRenderer.ts` classifies arm joints, leg joints, hands, feet, and grounded contacts. Grounded body parts map to joints through `CONTACT_TO_JOINT`.

## Front Projection Formula

Current projection is front view only. It ignores `z` and projects `(x, y)` into a normalized box:

```ts
const x = (joint.x - box.minX) / (box.maxX - box.minX);
const y = 1 - (joint.y - box.minY) / (box.maxY - box.minY);
```

Both coordinates are clamped to `[0, 1]`. The projection box is computed over all joints in the input pose set, padded by `PROJECTION_PADDING_RATIO`, and never allowed below `MIN_PROJECTION_SPAN`.

Pixel placement in SVG then maps normalized points into panel space:

```ts
x = FIGURE_PAD_X + point.x * (width - FIGURE_PAD_X * 2)
y = FIGURE_PAD_TOP + point.y * (height - FIGURE_PAD_TOP - FIGURE_PAD_BOTTOM)
```

Changing any of these constants or formulas moves every render. Treat that as a compatibility break unless the task explicitly asks for a visual correction.

## Motion Annotations

Movement strips render outgoing motion on each panel. The compiler stores `sequence[N].transition` as `transitions[N-1]`, so the renderer draws `transitions[index]` on `panel[index]`. This means transition data authored on CP4 appears as the arrow leaving CP3.

Supported glyphs:

- `lateral`: horizontal arrow.
- `spin`: small circular arc near the head.
- `linear`: straight arrow at an angle.
- `limb_arc`: larger arm/leg arc.

If a panel has `display_motion: 'suppress'`, hide the glyph without deleting semantic transition data.

## Renderer Invariants

- Refactors do not change existing SVG output.
- `view` is currently `'front'`; planned side/three-quarter/top views are Phase 2.5 and inactive without owner greenlight.
- SVG renderer has no domain validation logic.
- Projection functions are pure and deterministic.
- Labels and markers must stay escaped with `escapeXml`.
- Rendered figures should not depend on wall clock, random numbers, network, or file system state beyond the resolved input data.

## Tests To Update

Use focused tests:

- `tests/projection.test.ts` for projection boxes and normalized coordinates.
- `tests/renderer.test.ts` for panel count, SVG attributes, motion annotations, and visual-contract behavior.
- `tests/cli.test.ts` only when CLI output behavior changes.

When adding a visual feature, prefer assertions on SVG structure or data attributes over brittle full-SVG snapshots unless the exact string is the contract.

## Verification

For refactors:

```bash
npm test
git diff --stat output-movements/
```

`git diff --stat output-movements/` must be empty. If it is not empty, inspect the SVG diffs before proceeding.

For intentional render fixes:

```bash
npm test
npm run render:readme
git diff --stat output-movements/
```

The rendered diff should be limited to the movement or pose named by the task.

## Done Checklist

1. Identify whether the change belongs in projection, SVG rendering, or CLI orchestration.
2. Keep renderer inputs as resolved domain objects.
3. Add or update focused tests.
4. Run `npm test`.
5. Confirm rendered artifact diffs are either empty or intentionally scoped.
