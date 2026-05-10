Use this brief only when the task is to fix truthfulness or anatomy in an existing pose or rendered movement; do not use it to add new glossary rows from scratch.

# Quality Fixing Existing Pose

## One Task

Make one targeted quality fix to existing authored content: a pose atom in `content/movements/poses/*.json`, a movement recipe in `src/authoring/movements/*.ts`, or both when the rendered issue is caused by recipe order rather than anatomy. This workflow intentionally may change rendered SVG output; keep the change explainable and scoped.

## Known Issues

Use the live sources first: `specs/movement-glossary.md`, `specs/tasks.md`, and current rendered output. The task list references `docs/capoeira_feedback_5_3.md`; if a live copy exists, read it, but do not read quarantined copies under `.archive/`.

Current live issue list:

- `ginga_cocorinha`: legacy row; target ginga middle is `PARALELA`.
- `meia_lua_de_frente`: quality fix for pose order; owner note says hands suddenly go up in CP5.
- `queixada`: quality fix for pose order; do not reintroduce `STEP_FIENTA` without owner-approved teaching exception.
- `cocorinha`: quality fix for hand position.
- `bencao`: needs chamber revision; current five-CP recipe intentionally avoids `CHAMBER_LEFT_KNEE_FORWARD`.
- `step_fienta` and `step_fienta_step_forward`: user-facing spelling target is "Step Finta"; owner note says hands need improvement.

Treat this list as a triage aid, not a license to fix unrelated items in the same pass.

## Diagnose First

1. Use `npm run author:storyboard <movement_id>` to confirm checkpoint order, action phases, and where the problematic panel sits.
2. Use `npm run author:describe -- <POSE_ID>` to read the pose card and corporeal description.
3. Render only the suspect pose with `npm run author:preview -- <POSE_ID> output-movements/tmp.svg`.
4. If the issue appears only in a movement strip, inspect the recipe transition/display fields before changing pose coordinates.

Common diagnosis:

- Wrong checkpoint order or missing action: edit the recipe.
- Arrow appears on the wrong panel: remember `transition` on checkpoint N renders on panel N-1.
- Anatomy wrong everywhere a pose appears: edit or replace the pose atom.
- Anatomy wrong only for one movement's meaning: use movement-local `label`, `markers`, `required`, or a dedicated derived atom instead of changing a shared atom globally.

## Derived Atom Or Replace?

Use `derived_from` plus typed `modifiers` when the new pose is a small, legible variation of a trusted parent:

- one joint translates;
- one limb rotates around a root/tip chain;
- ground contacts change;
- left/right mirroring is the actual operation.

Use a full replacement with explicit `joints`, `body`, and `angles` when:

- multiple limbs change in coordinated ways;
- the center of mass, support base, or torso line changes;
- the existing parent is itself the thing being corrected;
- VPI recapture produced better full-body geometry;
- the rendered silhouette cannot be explained as a local modifier.

Every atom must have either a `description` block or explicit `description: null`. Most quality fixes should update the description when the body shape changes.

## Recapture Flow

When geometry is too suspect to tweak by hand:

1. Use the VPI pipeline once VPI.6 exists: `npm run ingest -- --image <path> --pose-id <ID> --movement <movement_id> --method hybrid`.
2. Review the proposed JSON and preview SVG under `review/artifacts/proposed-atoms/`.
3. If accepted, manually copy the improved atom into the appropriate family file under `content/movements/poses/`.
4. Keep provenance once the VPI provenance type exists.
5. Re-run preview and build checks.

If VPI is not implemented yet, keep hand edits minimal and document any remaining uncertainty in the task handoff or commit message.

## Files To Touch

Pose family files:

- `content/movements/poses/base.json` for ginga rest poses.
- `content/movements/poses/evasion.json` for `PARALELA`, `COCORINHA`, `ESQUIVA_DE_LADO`, and step finta atoms.
- `content/movements/poses/au.json` for inversion family atoms.
- `content/movements/poses/kicks.json` for kick checkpoints.

Recipe files:

- `src/authoring/movements/<movement_id>.ts`.
- `src/authoring/movements/index.ts` only if a new movement is introduced, which is uncommon for quality fixes.

Never hand-edit `content/movements/universe.json`.

## Validation Surface

Run these before claiming done:

```bash
npm run author:build
npm test
git diff --stat output-movements/
```

For intentional render fixes, `output-movements/` or README artifact diffs may be expected. Inspect them and be able to explain the visible change. If README-visible strips should update, run:

```bash
npm run render:readme
```

Useful targeted checks:

```bash
npm run author:storyboard <movement_id>
npm run author:describe -- <POSE_ID>
npm run author:preview -- <POSE_ID> output-movements/tmp.svg
```

## Done Checklist

1. Confirm whether the bug is recipe semantics or pose anatomy.
2. Make the smallest content edit that fixes the visible issue.
3. Update corporeal description if the body changed.
4. Regenerate `universe.json` with `npm run author:build`.
5. Run `npm test`.
6. Inspect rendered diffs; they should match the quality fix and nothing else.
