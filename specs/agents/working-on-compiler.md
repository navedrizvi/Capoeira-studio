Use this brief only when the task is to change source-to-IR compilation, movement expansion, or authoring validators; do not use it for renderer styling or pose-ingest tooling.

# Working On Compiler

## One Task

Edit the authoring compiler surface: `src/authoring/compileUniverse.ts`, `src/authoring/compile/*.ts`, `src/authoring/validate/*.ts`, `src/authoring/types.ts`, or closely related tests. The compiler lowers authored pose atoms and movement recipes into the committed `content/movements/universe.json`.

## Pass Order

`compileUniverse` runs in this order:

```text
assertUniqueIds(pose atoms)
assertUniqueIds(movement recipes)
validateRecipeShape(normal recipes)
compile normal recipes
compile variant recipes
compile explicit mirrors
auto-generate _left mirrors
parseCapoeiraUniverseJson(schema)
validateTechniqueGrammar(normal recipes, pose catalog)
```

The parse step resolves schema shape and derived poses. Validators that need concrete coordinates should run after parse through `validateTechniqueGrammar`.

## What Each Area Owns

`src/authoring/defineMovement.ts`

- Small DSL helpers: `defineMovement`, `defineMovementOverGinga`, `defineVariantMovement`, `defineMirrorMovement`.
- `defineMovementOverGinga` injects `GINGA_RLB` entry and a parity-based ginga exit.

`src/authoring/compile/movement.ts`

- Derives `pose_interface`, `inverse`, `transitions`, checkpoint annotations, weight trajectory, variants, and mirrors.
- Variants patch a base checkpoint and inherit omitted fields.
- Mirrors map pose ids to runtime `_MIRROR` ids and mirror movement direction.

`src/authoring/compile/transitions.ts`

- Converts adjacent checkpoints into transition edges.
- Keeps transition semantics out of the renderer.

`src/authoring/validate/grammar.ts`

- Shape checks before compile.
- Technique checks after schema parse.
- Home for authoring policy validators unless a new module is clearly cleaner.

`src/domain/schema.ts`

- Parses and validates the committed IR shape.
- Resolves `derived_from` poses and runtime mirror poses.
- Do not edit this for ordinary recipe policy unless the IR/schema type changes.

## Current Validator Responsibilities

Pre-compile recipe shape:

- recipe has at least entry and exit checkpoints;
- checkpoint pose ids exist;
- action is in `ACTION_VOCABULARY`;
- optional checkpoints include `optional_reason`;
- cyclic movements exit through the same pose atom they entered.

Post-parse technique grammar:

- declared `start_end_parity` matches entry/exit stances;
- grounded feet share a plausible ground line;
- ginga stance base is wide enough;
- `COCORINHA` has either support hands or deliberate guarda hands;
- action phases do not move backward;
- specific checks for `meia_lua_de_frente`, `queixada`, and `bencao`;
- `queixada` cannot include `STEP_FIENTA` without owner-approved teaching exception;
- pose atoms cannot carry global optional markers;
- every atom has a full description or explicit `description: null`.

## Adding A Validator Safely

1. Decide whether it needs raw source or resolved poses.
2. Put raw recipe/pose checks before compile only if they do not need derived pose resolution.
3. Put anatomical or cross-movement checks in `validateTechniqueGrammar` after `parseCapoeiraUniverseJson`.
4. Make the failure message name the movement or pose id and the broken rule.
5. Add a positive baseline test proving the current universe passes.
6. Add a negative test that mutates one recipe or atom and asserts `AuthoringValidationError`.
7. Keep it deterministic and local; no network, no ML, no time dependence.
8. If the rule changes public schema or types, update `specs/schema.md` with `npm run docs:schema`.

Do not add validators that encode one owner's current visual preference as a global rule unless the rule is actually reusable domain grammar.

## Generated Artifacts

`content/movements/universe.json` is generated. Never edit it by hand. After compiler changes:

```bash
npm run author:build
```

If `src/domain/types.ts` or schema-visible authoring types change:

```bash
npm run docs:schema
```

`npm test` freshness-checks both artifacts.

## Tests

Common test homes:

- `tests/authoring.test.ts` for compiler output, recipe policy, variants, and movement-specific validators.
- `tests/pose-descriptions.test.ts` for description contract.
- `tests/author-query-clis.test.ts` if query output changes.
- `tests/domain-purity.test.ts` if you touch context boundaries.
- `tests/sequencia.test.ts` if parity/composition behavior changes.

Prefer mutating existing `movementDefinitions` or loaded pose atoms inside a test to create negative fixtures. That keeps the test close to the live universe and avoids committing stale sample data.

## Done Checklist

1. Confirm the change belongs in compiler/validator rather than schema or renderer.
2. Add focused tests for success and failure behavior.
3. Run `npm run author:build`.
4. Run `npm test`.
5. Run `git diff --stat output-movements/`; compiler refactors should not move rendered output.
6. If schema docs changed, ensure `specs/schema.md` is regenerated and committed.
