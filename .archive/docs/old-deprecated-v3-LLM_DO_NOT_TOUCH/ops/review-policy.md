# Review Policy

Status: initial GitOps scaffold

## Lanes

Every change starts with local checks. Premium review is batched and routed only when the task packet asks for it.

| Change type | Local checks | Google bulk | Codex targeted | Human checkpoint |
|---|---:|---:|---:|---:|
| Small helper / isolated CRUD | yes | no | no | no |
| Feature slice demo | yes | yes | maybe | yes |
| Schema / migration | yes | maybe | yes | maybe |
| Parser / ontology | yes | yes | if risky | yes |
| Playback / rendering | yes | yes | if risky | yes |
| Storage backend | yes | maybe | yes | if UX/durability impact |
| Export path | yes | yes | maybe | yes |
| Ops / GitOps | yes | no | maybe | no |

## Required Local Checks

- Format/lint for touched languages.
- Unit tests for touched code.
- Schema round-trip tests for schema changes.
- Golden-output tests for CLI behavior.
- Property tests for deterministic engine math.
- Fast smoke tests for cross-boundary changes.

## Escalation

- Failed local checks return to implementation.
- Google findings become follow-up tasks unless they block the slice.
- Codex findings on contract breakage, overengineering, or hidden coupling block merge.
- Human review is mandatory for ontology meaning, lineage-sensitive claims, UX trust, rendering usefulness, and tone.

## No Silent Fallback Gate

Before any user-facing slice is promoted, verify that low confidence, missing animation, missing audio, parser/provider failure, invalid data, and export failure are visible to the user.
