---
version: 1
status: stub
depends_on: VPI.3
---

# VPI Semantic Fields Prompt

> **Stub — blocked on VPI.3.** This file will contain the exact prompt string
> sent to the vision LLM in `src/ingest/llm-semantic.ts`, including the
> JSON-schema contract, the ACTION_VOCABULARY enum, and the few-shot atoms.
> Bumping `version` requires updating the golden tests in VPI.3.

## Prompt (placeholder)

```
[VPI.3 will populate this section with the structured-output prompt,
 the full ACTION_VOCABULARY enum, the stance catalog, and 2–3 few-shot
 pose atom examples such as GINGA_RLB and STANDING_PARALLEL_PRE_KICK.]
```

## Output Schema

```json
{
  "role": "<PoseRole>",
  "stance": "<StanceId>",
  "label": "<string>",
  "markers": [],
  "ground_contacts": [],
  "description": {
    "body_shape": "<string>",
    "weight": "<left_foot|right_foot|both_feet|hands|transient>",
    "facing": "<forward|left|right|inverted>"
  }
}
```

## Versioning

When the prompt changes, increment `version` in the front-matter and update
the golden fixture in `tests/__fixtures__/ingest/` accordingly.
