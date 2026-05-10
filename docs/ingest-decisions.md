# Visual Pose Ingest Decisions

## Context

VPI needs an authoring-time path from still images to proposed pose atoms. The
runtime IR, compiler, renderer, and CLI remain deterministic and ML-free.

## Decision

Use MediaPipe Pose Landmarker / BlazePose GHUM 3D as the photograph geometry
stage. Wrap it as an optional subprocess launched from `src/ingest/pose-model.ts`
instead of adding MediaPipe bindings to the Node runtime. The subprocess must
accept an image path and print a JSON `LandmarkSample` with 33 landmarks and 33
confidence values.

`npm test` uses deterministic sidecar landmark JSON fixtures instead of running
MediaPipe. Live extraction is opt-in through `INGEST_POSE_MODEL_COMMAND`.

## Landmark Collapse

The 33 BlazePose landmarks collapse to the 15 canonical joints as follows:

| Canonical joint | BlazePose source |
| --- | --- |
| `head` | weighted average of nose, eyes, and ears |
| `neck` | average of left/right shoulders |
| `left_shoulder` / `right_shoulder` | landmarks 11 / 12 |
| `left_elbow` / `right_elbow` | landmarks 13 / 14 |
| `left_wrist` / `right_wrist` | landmarks 15 / 16 |
| `pelvis` | average of left/right hips |
| `left_hip` / `right_hip` | landmarks 23 / 24 |
| `left_knee` / `right_knee` | landmarks 25 / 26 |
| `left_ankle` / `right_ankle` | landmarks 27 / 28 |

The wrapper expects coordinates in Capoeira Studio project space: `+X` right,
`+Y` up, `+Z` toward viewer, floor near `y = 0`. If a concrete MediaPipe
subprocess emits image-normalized coordinates, it must convert to this frame
before returning JSON.

## Illustration Geometry

`llm_geometry` output is treated as already being in Capoeira Studio project
space and is not retargeted through `canonicalizeLandmarks`. The illustration
prompt constrains the model to project-space coordinates; the proposal writer
adds reviewer-facing bone-ratio advisories when those coordinates deviate more
than 30% from `CANONICAL_SKELETON`.

## Proposal Artifacts

Each ingest run writes a reviewer JSON with `vpi_review` notes, a pure
`*.commit.json` containing only the `AuthoredPoseAtom` shape to copy, and a
preview SVG rendered from resolved geometry. If the proposal uses
`derived_from`, the commit JSON stores `derived_from` and omits
`joints`/`body`/`angles`; the preview SVG still renders from the captured
geometry so the reviewer can compare the proposed silhouette.

## Consequences

The Node package stays light and deterministic. VPI can still use a real pose
model in authoring sessions, but CI validates the contract with small fixtures.

## Vision-LLM Providers

VPI supports two vision-LLM providers for the semantic and illustration-
geometry stages. Both implement the `VisionLLM & GeometryVisionLLM`
interfaces; the CLI selects via `--provider claude|gemini`.

- **Claude** (`src/ingest/claude.ts`, env `INGEST_LLM_API_KEY`). Default
  model `claude-sonnet-4-5`. Requires an Anthropic API key from
  console.anthropic.com (separate from the $20/mo Pro subscription).
  Strong structured-output discipline; first provider to ship.
- **Gemini** (`src/ingest/gemini.ts`, env `INGEST_GEMINI_API_KEY` or the
  Google-conventional `GEMINI_API_KEY`). Default model `gemini-2.5-pro`.
  Requires a Google AI Studio API key from https://aistudio.google.com —
  AI Studio offers a free tier sufficient for VPI authoring (low RPM but
  generous daily quota; VPI calls are sequential during review, so the
  rate ceiling is rarely reached). Also supports `gemini-2.5-flash` /
  `gemini-3-flash` for faster/cheaper iteration and `gemini-3-pro` when
  available in the caller's project via `INGEST_GEMINI_MODEL`.

Both providers load the prompts from `specs/prompts/vpi-*.md` verbatim.
Gemini requests `responseMimeType: "application/json"` in its
`generationConfig`; Claude relies on prompt-level "return only the JSON"
coaxing. Both responses go through the same `parseSemanticFields` /
`parseIllustrationGeometry` validators, so downstream pipeline behavior is
identical regardless of provider choice.

**Auto-detection.** When `--provider` is omitted, the CLI inspects env:
Gemini if only its key is present, Claude otherwise (including the
"no-key" case, which then errors out with a clear "key required" message
*only if* the pipeline actually needs to call the provider — sidecar JSONs
skip that path entirely).

**Why two providers.** Pro-tier chat subscriptions from both Anthropic and
OpenAI do not grant API access. Google AI Studio is the only path that
issues a free API key directly, and `gemini-2.5-pro`'s spatial grounding
is strong for pose-from-image extraction. We keep Claude as the default
because it was first and its structured-output track record is proven;
Gemini is the cheap/free alternative for authors without an Anthropic
budget.

## 2026-05-10 High-Quality VPI Provider Decision

VPI.6b makes Gemini the primary structured-output provider for the
high-quality authoring path when paid quota is available:
`INGEST_GEMINI_MODEL_HIGH=gemini-3.1-pro-preview`. The budget ladder is
`INGEST_GEMINI_MODEL_BUDGET=gemini-2.5-flash` by default, with
`gemini-2.5-pro` still suitable when a caller wants a stronger budget-tier
review and can tolerate slower/costlier calls.

Gemini calls now send explicit JSON schemas for semantic fields,
illustration geometry, 33-landmark extraction, high-quality correction, and
preview critique. The provider first uses the current GenAI structured-output
shape, `generationConfig.responseFormat.text.mimeType: application/json`, then
falls back to the raw REST `generationConfig.responseMimeType` +
`responseSchema` fields when the deployed REST endpoint rejects
`responseFormat`. The same TypeScript parsers still validate the response
before any artifact is written. Schema-constrained output catches provider
drift early; runtime validation keeps the compiler/renderer contract
authoritative.

OpenAI and Claude remain optional second-opinion reviewers for humans, not the
canonical high-quality joint-extraction path. Nano Banana Pro
(`gemini-3-pro-image-preview`, configured as `INGEST_GEMINI_IMAGE_MODEL`) is
allowed only for source-image cleanup or annotated visual references. If it is
used, both the original source image and the generated helper must be kept in
provenance/review notes. Canonical joints still come from the landmark draft,
structured Gemini correction, rendered-preview critique, and human acceptance.

High-quality VPI is a fuzzy form-match pipeline, not a body-size lock. The
initial landmark draft estimates the source figure's height envelope, torso
length, hip/shoulder width, upper/lower leg and arm lengths, torso/hip/shoulder
axes, and major silhouette axis. It then normalizes with a uniform scale into
Capoeira Studio project space so the visible person's relative proportions are
not compressed before the correction pass. Later authoring tools may resize or
retarget accepted atoms, but the initial VPI proposal should preserve the
source figure's long legs, height envelope, and major negative-space shapes.
