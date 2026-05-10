Use this brief only when the task is to implement or run Visual Pose Ingest for still images that propose new pose atoms; do not use it for hand-authoring movement recipes or runtime renderer work.

# Ingesting Pose From Image

## One Task

Work inside the Visual Pose Ingest bounded context, `src/ingest/`, or run the ingest CLI once it exists. The pipeline takes a still image and writes a proposed `AuthoredPoseAtom`, a clean commit JSON, and a preview SVG under `review/artifacts/proposed-atoms/<movement_id>/`. It never auto-writes to `content/movements/poses/*.json`.

The full task list lives in `specs/tasks.md` under `Visual Pose Ingest Pipeline`. Follow that ordering: VPI.0 -> VPI.1 -> VPI.2 and VPI.3 in parallel -> VPI.4 -> VPI.5 -> VPI.6 -> VPI.7 -> VPI.8.

## Boundaries

Allowed here:

- ML and external model calls, but only in `src/ingest/` authoring-time tooling.
- Proposed artifacts in `review/artifacts/proposed-atoms/`, ignored by git except `.gitkeep`.
- Tests that mock providers by default and skip live integration unless an env var is set.

Forbidden here:

- Importing `src/ingest/` from the compiler, renderer, CLI runtime, or domain IR.
- Requiring API keys, network, or ML for `npm test`.
- Writing proposals directly into `content/movements/poses/`.
- Re-running ingest at build time.
- Changing existing rendered figures silently.

## Data Contract

The output proposal should be a full `AuthoredPoseAtom` shape. Use `specs/schema.md` as the field reference. At minimum, the reviewer needs:

- `id`, `label`, `role`, `stance`, `phase`;
- resolved `joints`, `body`, and `angles`, unless deliberately using `derived_from`;
- `description` with `body_shape`, `weight`, `facing`, and optional `landmarks`;
- `provenance` once VPI.0 activates the type, with captured source image and ingest method.

The eventual provenance intent is:

```ts
{
  kind: 'captured',
  source: { image_path, ingest_method, captured_at },
  author: '<human or tool name>'
}
```

Use `ingest_method: 'pose_model'` for photo geometry, `'llm_geometry'` for line-drawing fallback, and `'hybrid'` when orchestration tries the pose model first and falls back by confidence.

## Pipeline Stages

Photo path:

1. Geometry stage: MediaPipe Pose Landmarker / BlazePose GHUM 3D reads the image and emits 33 landmarks with confidence.
2. Landmark remap: collapse 33 landmarks to the 15 `JointName`s used by the canonical skeleton.
3. Canonicalization: retarget bone lengths, align pelvis/world frame, floor grounded joints, zero unreliable z.
4. Semantic stage: a vision LLM returns role, stance, phase/action, label, markers, ground contacts, and description as structured output.
5. Proposal writer: emit JSON and preview SVG for human review.

Illustration path:

1. Semantic stage still runs.
2. LLM geometry fallback returns all 15 joint coordinates in normalized project space.
3. Proposal is flagged with `ingest_method: 'llm_geometry'`.
4. Human review treats the geometry as extra suspicious.

## CLI Usage

The CLI is shipped (VPI.6). Typical command:

```bash
npm run ingest -- \
  --image tests/__fixtures__/ingest/photo-ginga-sample.jpg \
  --pose-id TEST_POSE \
  --movement chapa \
  --method hybrid
```

Optional flags:

```bash
--method pose_model|llm_geometry|hybrid
--provider claude|gemini                # vision LLM provider (default: auto-detect from env)
--derived-from <POSE_ID>
--label "<display label>"
--semantic-json <path>     # explicit semantic sidecar, overrides auto-detect
--geometry-json <path>     # explicit geometry sidecar, overrides auto-detect
--landmarks-json <path>    # explicit pose-model landmark sidecar
```

Expected outputs:

```text
review/artifacts/proposed-atoms/<movement_id>/<POSE_ID>.json
review/artifacts/proposed-atoms/<movement_id>/<POSE_ID>.commit.json
review/artifacts/proposed-atoms/<movement_id>/<POSE_ID>.preview.svg
```

## Live Provider vs Offline Sidecar Authoring

The CLI supports two vision-LLM providers today:

- **Claude** (default) — `src/ingest/claude.ts`, key `INGEST_LLM_API_KEY`.
  Anthropic's $20/mo Pro plan does **not** include API access; an API key
  from console.anthropic.com with funded credits is required.
- **Gemini** — `src/ingest/gemini.ts`, key `INGEST_GEMINI_API_KEY` (or
  `GEMINI_API_KEY`). Free tier available at https://aistudio.google.com;
  default model `gemini-2.5-pro`, override with `INGEST_GEMINI_MODEL`.

Select with `--provider claude|gemini`, or omit the flag and the CLI
auto-detects from env: Gemini if only its key is present, Claude otherwise.
See `tasks.md` §VPI.3a for the full provider / cost comparison.

**Offline sidecar path** (works without any API key — used by all tests
and proven in VPI.6a):

- The CLI auto-detects `<image>.semantic.json` and `<image>.geometry.json`
  next to the input image and uses them in place of live LLM calls.
- Sidecar schemas must match `parseSemanticFields` (see
  `src/ingest/llm-semantic.ts`) and `parseIllustrationGeometry` (see
  `src/ingest/llm-geometry.ts`). Canonical examples live at
  `tests/__fixtures__/ingest/illustration-au.png.{semantic,geometry}.json`.
- All downstream pipeline stages (canonicalization where applicable,
  bone-ratio advisories, proposal writer, preview renderer, schema
  validation) still run — only the live vision call is skipped.

This is the designed-for-this-case path when the authoring agent is
itself a vision model (Kiro, Claude Code, etc.) and can produce the
structured output directly.

## Review Steps

For every proposal:

1. Open the preview SVG and compare it against the source image.
2. Check all 15 joints are present and anatomically plausible.
3. Check grounded contacts match visible support points.
4. Check `stance` is one of `rlb`, `llb`, `cocorinha`, `esquiva_lado`, `transient`; only `rlb` and `llb` carry `ginga_side`.
5. Check the action/phase matches the intended checkpoint when the atom is used in a recipe.
6. Check the `description` says what the rendered body actually shows.
7. If accepted, a human manually copies the atom from `<POSE_ID>.commit.json` into the correct family file under `content/movements/poses/`.
8. Preserve the `provenance` block on captured atoms; missing provenance defaults to `hand_authored`.
9. Run `npm run author:preview -- <POSE_ID> output-movements/tmp.svg` after copying.

## VPI Quality Rules

- Keep source images small enough for repo fixtures where tests need them.
- Do not commit private, copyrighted, or large reference media without owner approval.
- Prefer deterministic fixtures for tests; live LLM/provider tests must be opt-in.
- Line drawings are supported, but direct LLM geometry is lower trust than photo geometry.
- Treat `llm_geometry` bone-ratio advisories as review signals, not automatic rejections.
- Existing atoms stay stable unless the task is explicitly a quality fix.

## Done Checklist

For implementation tasks, run:

```bash
npm test
git diff --stat output-movements/
```

For accepted pose atoms, also run:

```bash
npm run author:build
npm run author:preview -- <POSE_ID> output-movements/tmp.svg
```

If a README-visible row changes, run `npm run render:readme`.
