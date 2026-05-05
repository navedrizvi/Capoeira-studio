# Beta Resource Plan - Au Pose Strip (v5)

> Agent note: this is part of an agent-neutral spec pack. Use this file only for Au pose readability and content-quality checks after reading `00-agent-brief.md`.

## Purpose

This replaces the v4 capture-heavy plan for the immediate beta. The beta does not need video capture, MediaPipe, Movement Studio, or a source corpus. Phase 1 needed one hand-authored Au movement file that renders as five front-facing stick-figure panels.

Phase 2 keeps this file as a historical readability checklist for the existing five core Au CPs. The current Au movement is authored inside the shared universe and renders as seven CPs: right-leg-back ginga entry, the five core Au poses, and right-leg-back ginga exit.

The beta proof is:

```text
modular pose JSON + TypeScript movement recipes -> generated universe JSON -> TypeScript validation -> SVG projection -> front-view pose strip
```

## Content Source of Truth

Primary file:

```text
content/movements/universe.json
```

`content/movements/universe.json` owns the current runtime data. After the Phase 2 authoring simplification, it should be generated from modular pose JSON and TypeScript movement recipes. The old `au.json` path is historical Phase 1 context only.

- canonical pose order
- 15-joint positions
- ground/air contact metadata
- angle/orientation notes
- entrada/exit/momentum/rhythm metadata
- transition metadata between adjacent canonical poses

No separate database, browser editor, or alternate-view pose file should exist for beta.

## Au Pose Checklist

### CP1 - Start/Exit

Must read as:

- standing
- feet grounded
- ready to enter or finish
- body upright enough to contrast with CP2 and CP4

### CP2 - Tilted Entry

Must read as:

- torso tilted
- one hand reaching toward or touching the ground
- momentum being created
- legs beginning to pass over the body line

### CP3 - Inverted Support

Must read as:

- inverted
- hands grounded
- feet in the air
- closest beta approximation of a handstand/peak Au moment

### CP4 - Tilted Exit

Must read as:

- body tilted to the other side
- exit hand/foot relationship visible
- momentum being recovered
- mirrored contrast against CP2

### CP1_STEP_EXIT - Step Exit

Must read as:

- standing again
- feet grounded
- exit completed
- visually part of the CP1 family while still occupying the fifth panel

## Front View Rule

Author the pose once. Render the front view once.

- Front view projects the authored x/y skeleton as if the camera is looking at the stick figure's face.
- Back view is not beta scope.
- Do not hand-author alternate-view Au files.

## Metadata to Preserve

Each pose should include:

- `body.ground_contacts`
- `body.airborne_parts`
- `angles.rotation_degrees`
- `angles.notes`
- `phase.entrada`
- `phase.exit`
- `phase.momentum`
- `phase.rhythm`

The renderer can ignore metadata it does not yet visualize, but the JSON should preserve it so the domain model can grow naturally.

## Not Needed for Beta

- Sony camera setup
- capture folders for bencao/queixada/meia_lua_de_frente
- capture logs
- SourceClip records
- ExtractedPoseTrace records
- MediaPipe
- relationship edges
- parser fixtures
- WebM export fixtures
- broad ontology

## Manual Review

The builder should inspect the rendered front strip and answer:

1. Are there exactly five core Au panels for Phase 1, or seven total panels after the Phase 2 ginga-entry/ginga-exit refresh?
2. Does CP1 look standing?
3. Does CP2 look like entry into Au?
4. Does CP3 look inverted?
5. Does CP4 look like exiting on the other side?
6. Does CP1_STEP_EXIT look like a completed step exit?

The beta is ready when the answer is yes without relying on animation or explanatory text.
