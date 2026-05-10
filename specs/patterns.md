# Abstract Patterns in Use

Read this when a test, invariant, or file structure doesn't fit a familiar
mental model and you need to know *why* it's shaped that way before editing
it. Each pattern is one or two paragraphs. Canonical examples point at real
files.

This file is reference material, not a brief. You do not need it to perform
a task. Read it when you're surprised.

---

## 1. Committed goldens (expected-output fixtures)

A **golden file** is a committed artifact holding the exact expected output
of a deterministic function. The test loads the golden, runs the function
live, and asserts byte-for-byte (or structural) equality. Used when the
output is high-dimensional enough that hand-writing the assertion would be
worse than committing a blob.

**Why we use it:** not just convenience. It forces every intentional output
change to show up as a reviewable diff in git. If someone "fixes" a test by
editing the golden, the diff is visible at review time. If the golden is
freshness-checked, you can't ship a silent behavior regression.

**Where it lives:**
- `tests/__goldens__/author-list-poses.json` — `author:list --scope=poses`
  output. Covers every pose atom. Tests in `tests/author-query-clis.test.ts`.
  Updated by hand when a pose is added/renamed.
- `tests/__goldens__/rust-geometry.json` — TypeScript kernel output over the
  full universe. Regenerated via `npm run kernel:golden`. The Rust-readiness
  test (Phase 5 prep) asserts the TS kernel still produces this exact shape;
  when a Rust port lands, it must produce the same bytes.
- `tests/__fixtures__/ingest/vpi-{semantic,geometry}-*.v1.fixture.json` —
  committed VPI prompt outputs for parser golden testing (ACI.6).

**Companion pattern:** committed test fixtures (`tests/__fixtures__/`) are
goldens for *inputs*, not outputs. E.g. `illustration-au.png` + its sidecar
JSONs let the VPI pipeline run deterministically without a live LLM.

**Regeneration discipline:** a golden is only updated when the underlying
behavior intentionally changes. The update is a separate commit step — the
test failing is the signal that *you* must decide whether the change is
correct. Don't `jq` a diff away.

---

## 2. Freshness checks (committed-artifact invariants)

Several committed files are *generated* from source. To stop the source and
its generated artifact from silently drifting, `npm test` runs freshness
checks that recompute the artifact and compare against what's on disk.

**Examples:**
- `content/movements/universe.json` ← `scripts/check-universe-fresh` runs
  the front-end and diffs. Fails if a recipe or pose atom is edited without
  `npm run author:build`.
- `specs/schema.md` ← `scripts/check-schema-doc-fresh.mjs` regenerates from
  `src/domain/schema.ts` and diffs.
- `output-movements/**/cli-strip/*.svg` ← `scripts/check-readme-artifacts-fresh.mjs`
  checks the committed README-visible strips are current.

**Why it's not just "regenerate in CI":** the committed artifact is the
review surface. If CI regenerates silently, renderer regressions land
invisibly. The freshness check forces the human to run the regenerator and
see the diff.

---

## 3. Compiler with committed IR

The system is a compiler: `source` (pose atoms + recipes) → *front-end*
(validate, compile, derive) → `universe.json` (the **IR**) → *back-end*
(parse, resolve, project, render).

The IR is **committed** to git. This is the unusual part. Most compilers
treat their IR as an in-memory intermediate; we persist it because:
- It's the single artifact the renderer and browser will read.
- Freshness-checking it catches source/IR drift at test time.
- Phase 3 (browser) can load it without re-running the compiler.

**Invariant:** never hand-edit `universe.json`. Always `npm run author:build`.

---

## 4. Derived vs authored surface

The author-edit surface is intentionally small: pose JSONs and recipe TSs.
Everything else — `pose_interface`, `inverse`, `transitions`,
`checkpoint_annotations`, variant expansions, `_left` mirrors — is
**derived** by the compiler.

**Why it matters when editing:** if you find yourself writing something the
compiler would derive, you're on the wrong layer. E.g. do not author a
`*_left.ts` recipe — the mirror pass auto-generates it.

**Companion rule:** movement-local optionality. A checkpoint can be
`required: false` inside a specific recipe, but a pose atom cannot be
globally optional. The validator rejects `markers.kind === 'optional'` on a
pose atom (see `validate/grammar.ts`). Optionality is a recipe property, not
a pose property.

---

## 5. Closed enums as type-level laws

Several domains are closed: any new member needs a type-level change, not
just a data edit.

- `ACTION_VOCABULARY` in `src/domain/types.ts` — 25 actions × 7 phases.
  `MovementAction = keyof typeof ACTION_VOCABULARY`. A new action cannot
  exist in a recipe without editing this constant.
- `StanceId` — `rlb | llb | cocorinha | esquiva_lado | transient`.
- `PoseRole` — 19 named roles; semantic stage's LLM prompt is constrained
  to this enum via structured output.
- `BodyPart` — the grounded-contact vocabulary.

**Why closed:** validators and renderers can do case analysis. A
capoeirista reading a recipe sees a known verb. LLMs producing structured
output cannot invent drift.

**Phase order is a closed *partial order*:** `entry → setup → load → peak →
impact → recovery → exit`. Within a recipe, phases must not go backward.
Skipping phases is fine (beija-flor goes `entry → impact → recovery →
exit`).

---

## 6. Bounded contexts (DDD discipline)

Four sibling contexts, each with explicit import boundaries:

| Context | Responsibility | Imports from |
|---|---|---|
| `src/domain/` | IR types, schema, resolver, mirror, stance composition | (self) |
| `src/authoring/` | Front-end compiler, recipe DSL, validators | `domain` |
| `src/render/` | Projection, SVG emission | `domain` |
| `src/ingest/` | VPI authoring-time ML tooling | `domain`, `authoring` (types only) |

**Enforced invariants:**
- `domain`, `authoring`, `render` **never** import from `ingest`.
- `npm test` stays ML-free: no live LLM, no network, no API keys.
- The runtime CLI (`src/cli.ts`) never touches `src/ingest/`.

Why: ingest introduces ML as authoring-time tooling; the runtime and test
loop must remain deterministic. Boundary violation would pull ML
dependencies into the compiler and block the Rust readiness plan.

---

## 7. Discriminated unions for shape variants

Sum types with a `kind` tag, exhaustively handled:

- `PoseProvenance = { kind: 'hand_authored' } | { kind: 'captured', source, author }`.
  Schema parser defaults missing provenance to `hand_authored`. VPI ingest
  emits `captured`.
- `MovementDefinition = MovementRecipe | VariantMovementRecipe | MirrorMovementRecipe`
  (discriminated by `type`). `compileUniverse` partitions them and routes
  each through the right compile pass.
- `MotionAnnotation = lateral | rotate | limb_arc | linear`. Each renderer
  case draws a different arrow shape.

**Companion:** `src/fp/exhaustive.ts::assertNever` — if you add a new kind
and miss a switch case, the compiler catches it. If somehow you bypass the
compiler, this throws at runtime with the unhandled value.

---

## 8. Branded types (Rust-readiness nominal typing)

`Brand<Base, Tag>` in `src/fp/brand.ts` gives nominal typing at the type
level with zero runtime cost:

```ts
type MovementId = Brand<string, 'MovementId'>;
type CanonicalPoseId = Brand<string, 'CanonicalPoseId'>;
```

A function that wants a `MovementId` will not accept a raw `string`. The
`brand<Base, Tag>(value)` constructor is an unchecked cast — the validator
upstream is responsible for ensuring the string actually is a movement id.

**Why it matters:** (1) catches typo bugs at authoring time, (2) when Phase
5 Rust lands, these brands map 1:1 to Rust newtypes, so the TS surface is
already shaped for the port. See `tests/rust-readiness.test.ts`.

---

## 9. Effect library primitives

`Option`, `Either`, and `NonEmptyReadonlyArray` replace nullable/throwy
patterns on hot paths:

- `parseCapoeiraUniverseJsonResult` returns `Either<CapoeiraUniverse,
  ParseError>` — error-as-value, Rust-ready. The throwing
  `parseCapoeiraUniverseJson` wraps it for the convenience call sites that
  existed first.
- `NonEmpty.head` / `NonEmpty.last` — checked access; no "array could be
  empty" shrug.
- `optionalProperty(key, Option)` — emit a JSON key only when the value is
  `Some`. Keeps generated JSON clean of `undefined`.

---

## 10. Validator pass order

`compileUniverse` runs passes in a fixed order, each with one
responsibility:

```
assertUniqueIds
  → validateRecipeShape
  → compile normal recipes
  → compile variants
  → compile explicit mirrors
  → auto-generate _left mirrors for non-cyclic movements
  → parseCapoeiraUniverseJson (schema parse)
  → validateTechniqueGrammar (parity, ground contacts, phase order, queixada double-load, global-optionality ban)
```

When a validation error appears, the pass name tells you the layer. Adding
a new validator means inserting a pass in the right place — don't bolt a
check onto an existing pass.

---

## 11. Schema-as-contract + auto-generated doc

`src/domain/schema.ts` is the source of truth for the IR contract (Effect
Schema). `specs/schema.md` is **generated** from it by
`scripts/emit-schema-doc.mjs` and freshness-checked.

Agents editing pose atoms or recipes should read `specs/schema.md` (the
human- and LLM-readable prose form) rather than the 1k+ line parser. If the
two disagree, the parser is correct and `npm test` will flag it.

---

## 12. Prompt versioning with fixtures

VPI prompts (`specs/prompts/*.md`) carry `version:` front-matter. Each
version has a committed golden fixture at
`tests/__fixtures__/ingest/vpi-*.v<N>.fixture.json` that the parser must
accept. Bumping the prompt version requires updating the golden.

This is version-control for *semantic* contracts — the prompt's idea of
what structured output it asks for. Without it, a prompt edit could
silently change the shape the downstream pipeline expects.

---

## 13. Sidecar fixtures for offline LLM pipelines

The VPI CLI auto-detects `<image>.semantic.json` and `<image>.geometry.json`
next to an input image and uses them instead of calling the vision provider.
This is both:

- How the test fixtures work (deterministic, no API key in `npm test`).
- How offline authoring works when the API key is absent — a human (or an
  AI agent like Kiro) pre-produces the structured output, writes it as a
  sidecar, and runs the CLI. The pipeline still validates, canonicalizes,
  and emits proposal + preview, identical to a live run.

Seen in action: `tests/__fixtures__/ingest/illustration-au.png.*.json`.
Documented offline path for VPI.6a Beija-flor ingest.

---

## 14. Provenance everywhere

Every `CanonicalPose` carries a `provenance` union. Missing provenance
defaults to `{ kind: 'hand_authored' }` at parse time. VPI-captured atoms
carry `{ kind: 'captured', source: { image_path, ingest_method,
captured_at }, author }`.

This is the trail for "where did this geometry come from" — essential once
the pose universe mixes hand-authored and machine-extracted atoms.
`BEIJA_FLOR_IMPACT` is the first committed captured-provenance atom (VPI.6a,
2026-05-10).

---

## 15. Auto-mirroring (no duplicate recipes)

`compileUniverse` auto-generates a `_left` mirror for every non-cyclic
movement. The mirror uses runtime `_MIRROR` pose ids that the schema parser
resolves lazily via `src/domain/mirror.ts`. **Do not author `*_left.ts`
files.** The readme's "Southpaw stance" column is entirely derived output.

---

## 16. Per-task agent briefs (ACI)

`specs/agents/<workflow>.md` — one brief per common workflow, each ≤3k
tokens, self-contained. The ACI thesis is that an agent should be able to
complete a task by reading `AGENTS.md + one brief + one source file`, not
by grepping the whole repo. If you land on a task and can't find a brief
that matches, that's a gap — flag it.

---

## 17. Universe-as-read-model

`content/movements/universe.json` is the single read artifact. The
renderer, CLI, future browser loader, and Rust kernel all read only this.
Never hand-edit; regenerate with `npm run author:build`. This is what lets
the source layer iterate on DSL shape without churning downstream
consumers.
