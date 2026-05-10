---
version: 1
status: stub
depends_on: VPI.5
---

# VPI Geometry from Illustration Prompt

> **Stub — blocked on VPI.5.** This file will contain the exact prompt string
> sent to the vision LLM in `src/ingest/llm-geometry.ts` for the illustration
> geometry fallback path. Bumping `version` requires updating the golden tests
> in VPI.5.

## Prompt (placeholder)

```
[VPI.5 will populate this section with the geometry-extraction prompt for
 line-drawing illustrations. The prompt asks the vision LLM to return joint
 coordinates in the normalized unit space used by existing pose atoms:
 pelvis ≈ (0, 0.5, 0), head y ≈ 1.1, feet y ≈ 0.]
```

## Output Schema

```json
{
  "joints": {
    "head":           { "x": 0, "y": 1.1, "z": 0 },
    "neck":           { "x": 0, "y": 1.0, "z": 0 },
    "left_shoulder":  { "x": 0.2, "y": 0.9, "z": 0 },
    "right_shoulder": { "x": -0.2, "y": 0.9, "z": 0 },
    "...": "all 15 JointName keys required"
  },
  "ingest_method": "llm_geometry"
}
```

## Joint Names (all 15 required)

`head`, `neck`, `left_shoulder`, `right_shoulder`, `left_elbow`, `right_elbow`,
`left_wrist`, `right_wrist`, `pelvis`, `left_hip`, `right_hip`, `left_knee`,
`right_knee`, `left_ankle`, `right_ankle`

## Coordinate Space

- Pelvis at approximately `(0, 0.5, 0)`
- Head top at approximately `y ≈ 1.1`
- Grounded feet at approximately `y ≈ 0`
- Figure faces `+X` (viewer's right in front view)
- `z = 0` for all joints (monocular illustration; no depth)

## Versioning

When the prompt changes, increment `version` in the front-matter and update
the golden fixture in `tests/__fixtures__/ingest/` accordingly.
