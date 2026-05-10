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
