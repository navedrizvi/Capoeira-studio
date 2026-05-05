# System Design

Update this file when the pipeline, file layout, or commands change.

## Pipeline

```
content/movements/poses/*.json + src/authoring/movements/*.ts
  -> compiler (src/authoring/)
  -> content/movements/universe.json
  -> validation + resolution (src/domain/)
  -> projection + SVG rendering (src/render/)
  -> CLI output (src/cli.ts)
  -> README glossary artifacts
```

## File Layout

| Path | What |
| --- | --- |
| `content/movements/poses/*.json` | Pose atoms: joints, contacts, stance, validation_exceptions |
| `src/authoring/movements/*.ts` | Movement recipes: ordered checkpoints, descriptions |
| `src/authoring/compile/` | Compiler: movement, transitions, pattern |
| `src/authoring/validate/grammar.ts` | Technique grammar policies |
| `src/authoring/compileUniverse.ts` | Compiler orchestrator |
| `content/movements/universe.json` | Generated runtime read model |
| `src/domain/types.ts` | `ACTION_VOCABULARY`, all domain types |
| `src/domain/schema.ts` | Structural validation, movement resolution |
| `src/domain/sequencia.ts` | Sequencia composition with stance trace |
| `src/domain/mirror.ts` | Runtime mirrored poses |
| `src/render/` | Projection + SVG stick-figure rendering |
| `src/cli.ts` | CLI entry point |

## Commands

```bash
npm run author:build              # Regenerate universe.json
npm run author:storyboard <id>    # Movement review table
npm run author:preview <id>       # Single-pose SVG
npm run render:readme             # Regenerate README artifacts
npm test                          # Everything: build + tests + freshness checks
```

## Key Decisions

- **Closed action vocabulary.** `MovementAction = keyof typeof ACTION_VOCABULARY` with `ActionPhase` classification. Generic phase-order validation. New actions go in `src/domain/types.ts`.
- **Recipes are the grammar.** Compiler derives pose_interface, inverse, transitions, pattern metadata, checkpoint annotations from recipe checkpoints.
- **Movement-local optionality.** `required` on checkpoints, not global pose atoms.
- **validation_exceptions on poses.** Per-pose documented exemptions, not hardcoded id lists.
- **Generated universe is committed.** Freshness enforced by `npm run author:check`.
- **Parity model.** `start_end_parity: 'same' | 'opposite'` — the type signature for sequencia composition.
- **Direction validation.** Mirror pairs must have inverse directions.
