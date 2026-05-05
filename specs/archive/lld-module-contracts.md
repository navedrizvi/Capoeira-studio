# Low-Level Design - Module Contracts: Capoeira Sequencia Beta

> Audience: any implementation agent building the beta.
> Authority: subordinate to `requirements.md` and `design.md`.
> Scope: TypeScript, generated universe JSON, modular pose JSON, TypeScript movement recipes, SVG renderer, CLI-generated static files, and Sequencia resolution. No Rust/WASM.
> Start: read `00-agent-brief.md` before applying these contracts.

## LLD-1: Domain Constants

### File

`src/domain/types.ts`

### Exports

See [`src/domain/types.ts`](../../src/domain/types.ts).

### Behavior Contract

1. `JOINT_NAMES` has exactly 15 entries.
2. `BONE_CONNECTIONS` only references names from `JOINT_NAMES`.
3. Bone topology must draw head, torso, arms, and legs well enough for an Au stick figure.

### Do Not

- Add individual joint IDs.
- Add 18-joint v4 skeleton complexity for beta.
- Add MediaPipe landmark names to the domain model.

## LLD-2: Domain Types

### File

`src/domain/types.ts`

### Exports

See [`src/domain/types.ts`](../../src/domain/types.ts).

### Behavior Contract

These are data contracts only. They must not import DOM APIs, renderer code, server code, or Node filesystem APIs.

`Sequencia` is the low-level contract name. Use "movement composition" for the higher-level feature area that includes pattern language, sketches/photos as authoring references, CP selection, movement selection, and sequencia construction.

## LLD-3: Movement Validation

### File

`src/domain/schema.ts`

### Exports

See [`src/domain/schema.ts`](../../src/domain/schema.ts).

### Behavior Contract

`parseCapoeiraUniverseJson` must:

1. Validate top-level universe fields.
2. Validate any number of top-level pose atoms.
3. Validate every pose has all 15 joints.
4. Validate all joint coordinates are finite numbers.
5. Validate movement pose interfaces reference existing pose atoms.
6. Validate authored transition annotations reference existing pose atom IDs and connect adjacent pose-interface pairs.
7. Validate movement rhythm and lineage references point to known top-level records.
8. Reject movement JSON that embeds `canonical_poses` directly inside a movement.
9. Validate `kind` as `reversible_pose_function` or `cyclic_oscillation`.
10. Require `inverse` for `reversible_pose_function` unless `mirror_of` is set.
11. Require `pose_interface.exit === pose_interface.entry` for `cyclic_oscillation`.
12. Resolve one-hop `derived_from` pose geometry from source pose atoms.
13. Validate `pattern.start_end_parity` against entry/exit pose stances.
14. Reject authored `inverse` on a mirrored movement.
15. Validate authored sequencias for stance mismatches and non-empty refs.
16. Return a typed `CapoeiraUniverse` containing only explicitly validated fields.

Phase 2 Au has 7 references; see [`src/domain/schema.ts`](../../src/domain/schema.ts) for the live invariants.

### Error Contract

Throw `MovementValidationError` or a normal `Error` with a clear message. The CLI catches top-level errors, writes them to stderr, and exits with code 1.

### Do Not

- Coerce missing joints.
- Silently reorder canonical poses.
- Silently accept transition annotations that skip outside the pose-interface chain.
- Store `canonical_poses` inside a movement. Persistent movements reference pose atoms by ID.

## LLD-4: Movement Resolution

### File

`src/domain/schema.ts`

### Behavior Contract

`movementPoseOrder` derives `[entry, ...through, exit]` from the movement pose interface. `resolveMovement` returns the ordered pose atoms, resolves label templates such as `{kick}`, derives missing transition pairs from the pose interface, and builds runtime mirrors when `mirror_of` is present.

## LLD-5: Projection

### File

`src/render/project.ts`

### Exports

See [`src/render/project.ts`](../../src/render/project.ts).

### Behavior Contract

`computeProjectionBox` must:

1. Read all joints from all resolved movement poses.
2. Compute one stable 2D front-view bounding box from `x` and `y`.
3. Add a small padding so limbs do not touch panel edges.

`projectPose` must:

1. Project `x` and `y` to normalized SVG coordinates.
2. Invert `y` for screen space if needed.
3. Preserve pose label, role, and body contact metadata.
4. Return exactly 15 projected joints.

### Do Not

- Recompute a different box for each pose.
- Mutate the input movement.
- Read or write DOM.

## LLD-6: SVG Renderer

### File

`src/render/svgRenderer.ts`

### Exports

See [`src/render/svgRenderer.ts`](../../src/render/svgRenderer.ts).

### Behavior Contract

`renderPoseSvg` must:

1. Return a complete SVG string for one canonical pose.
2. Draw all bone connections.
3. Draw joint markers.
4. Render the pose label when `showLabels !== false`.

`renderMovementStripSvg` must:

1. Validate or assume already-validated `Movement` or `Sequencia`.
2. Compute one projection box for all canonical poses.
3. Render exactly the resolved movement pose count in canonical order.
4. Return a wrapper string containing the rendered panels.

### Do Not

- Use Canvas for beta.
- Add back-view output to the beta path.
- Depend on React or another framework.

## LLD-7: CLI

### File

`src/cli.ts`

### Exports

No required exports. Node CLI entrypoint.

### Behavior Contract

1. Parse command arguments; handle `--sequencia` flag.
2. Read and validate the movement universe JSON.
3. Resolve requested movement or sequencia.
4. Render SVG panels, strips, or both.
5. Write `manifest.json` and a self-contained `index.html` viewer.

### Supported Current Command

```bash
npm run cli -- <movement_id> [--mode strip|panels|both] [--out dir] [--view front]
npm run cli -- --sequencia <m1> <m2> ... [--mode strip|panels|both] [--out dir] [--view front]
```

### Phase 3 Browser Target

A static Phase 3 Sequencia Notebook MVP will use the browser-safe domain layer from `src/domain/index.ts`.

### Do Not

- Add database, auth, parser endpoints, or LLM/ML endpoints.
- Generate pose data at runtime.

## LLD-8: Sequencia Resolution

### File

`src/domain/sequencia.ts`

### Behavior Contract

`resolveSequencia` must:

1. Resolve each movement reference.
2. Require `movement[i].exit_stance == movement[i+1].entry_stance`.
3. Concatenate `pose_atoms`, dropping the duplicate connector pose at joins.
4. Track segment boundaries using inclusive shared indices.

## LLD-9: Universe JSON Contract

### File

`content/movements/universe.json`

### Required Shape

The universe JSON contains `pose_atoms`, `movements`, `sequences`, `rhythms`, and `lineages`. Each pose atom object must include the full fields from `CanonicalPose` or reference a source via `derived_from`. Movement objects must reference pose atoms.

This file is a generated runtime read model. The CLI and browser-safe domain layer may continue to load it, but human movement composition edits should happen in TypeScript movement recipes and modular pose JSON.

Compatibility rule: compiler or contract changes must preserve existing rendered CP order, pose geometry, and README-visible figures unless an explicit content-quality task changes them.

## LLD-10: Pose Authoring Compiler

### Files

`src/authoring/types.ts`
`src/authoring/defineMovement.ts`
`src/authoring/compileUniverse.ts`
`src/authoring/build-universe-cli.ts`
`src/authoring/check-universe-fresh-cli.ts`
`src/authoring/universeMetadata.ts`
`src/authoring/movements/*.ts`
`content/movements/poses/*.json`

### Behavior Contract

The authoring compiler must:

1. Read modular pose JSON files containing only pose atom content.
2. Read TypeScript movement recipes containing ordered movement-local checkpoints.
3. Generate `content/movements/universe.json` in the existing `CapoeiraUniverse` shape.
4. Derive `pose_interface.entry`, `pose_interface.through`, and `pose_interface.exit` from recipe sequence order.
5. Derive reversible movement inverse pose interfaces by reversing the recipe sequence.
6. Derive transition IDs and adjacent `from`/`to` pairs from recipe sequence order.
7. Derive mirror movement stubs from `mirror_of` recipes without requiring authors to maintain mirror through arrays.
8. Preserve or generate `Movement.pattern` metadata from recipe aliases, parity, stance checkpoints, movement refs, and explicit pattern steps.
9. Keep movement-local required/optional checkpoint annotations out of global pose atom metadata.
10. Validate technique grammar policies described in `../pose-authoring-simplification.md` before writing generated JSON.
11. Validate the generated universe through `parseCapoeiraUniverseJson`.
12. Provide a package script that fails if generated `content/movements/universe.json` differs from the committed file.

### Do Not

- Move rendering logic into the authoring compiler.
- Require authors to hand-write inverse order, mirror order, or transition pairs.
- Use a browser UI, parser, LLM provider, MediaPipe, database, or Rust/WASM in this compiler.

## LLD-11: Future Pattern-Language Contract

### Status

Phase 2 modeling aid. See [`specs/pattern-language.md`](../pattern-language.md).

## LLD-12: Verification Commands

Use the repo's real package scripts. Verification must include generated universe freshness, validation/resolution/purity, and README artifact freshness. Use `npm test` for the full local check, `npm run author:build` to regenerate `content/movements/universe.json`, and `npm run render:readme` to refresh committed SVG artifacts.
