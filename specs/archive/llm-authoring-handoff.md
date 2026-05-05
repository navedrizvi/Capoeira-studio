# LLM-Assisted Movement Authoring - Handoff

> Audience: the next senior/principal-level engineer working on the authoring core.
> Authority: this is a forward design doc, not a green-light to ship code that contradicts existing Phase 2/3 boundaries. Spec updates that landed alongside this doc add the cross-links; the substance is here.
> Scope: the pose-atom + movement-recipe pipeline (Phase 2 active), and the seams it leaves open for sequencia authoring (Phase 3). No browser UI, no LLM provider, no MediaPipe, no DB.

This doc is the result of a deep review of `src/authoring/`, `src/domain/`, the spec pack, and the latest two commits (`3aee36a` "refactor" and `1320f5f` "w"). It is opinionated. It is also written so a fresh engineer can pick up cold.

---

## 1. The big picture in one paragraph

The repo authors capoeira movement truth at three levels: **pose atoms** (15 joints in 3D, in modular JSON), **movement recipes** (TypeScript object literals composing pose atoms via ordered checkpoints), and a **generated universe** (the runtime read model). The compiler in [src/authoring/compileUniverse.ts](src/authoring/compileUniverse.ts) is the translation: ordered `MovementCheckpoint[]` → `Movement` with derived `pose_interface`, inverse, transitions, mirror stubs, and pattern metadata. This is real DDD progress. The current pain — and the work this handoff plans for — is that **pose-atom authoring still requires a human to hand-place 15 × 3 numbers per pose**, and **the recipe layer still leaks global pose IDs (`Q_CP3`, `Q_LOAD`, `MLF_CP3`) into composition**, which means the recipes are not yet a pattern language. The owner's stated goal — "the figures themselves are the pattern language" — is achievable but blocked on three concrete primitives: a richer pose-derivation grammar, a closed action vocabulary, and a corporeal description layer that an LLM (or future small ML model) can ground its intent against.

---

## 2. Review of the latest two commits

### `3aee36a "refactor"` — the real authoring landing

This is the load-bearing commit. It implements the architecture in [pose-authoring-simplification.md](pose-authoring-simplification.md):

- splits `content/movements/universe.json` into modular pose JSON + 11 TypeScript movement recipes
- adds the compiler at [src/authoring/compileUniverse.ts](src/authoring/compileUniverse.ts)
- adds technique grammar policies (kick action presence/order, double-load policy, ground contact tolerance, ginga base width)
- wires the `author:build` / `author:check` / `check:artifacts-fresh` script gates
- adds the right regression tests in [tests/authoring.test.ts](tests/authoring.test.ts): one-line Queixada `STEP_FIENTA` removal, MLF CP5 movement-local requiredness, Ginga compatibility, Bencao five-CP compatibility

What works:

- **One-file edits** for the two correction commands the spec promised. The tests prove it.
- **Pure derivation** of inverse, transitions, mirror through-arrays, and most pattern step metadata. Authors do not hand-maintain six places anymore.
- **Movement-local optionality** lives on checkpoint annotations, not on global pose markers. The MLF CP5 / `MLF_CP6` confusion is structurally fixed.
- **Browser-safe domain layer** [src/domain/index.ts](src/domain/index.ts) cleanly separates `node:*`-using authoring tooling from the runtime domain. Phase 3 can load the generated universe over HTTP.

What is rough:

- The compiler is a 437-line single file that conflates compilation, validation, and policy enforcement. See §6.
- Action vocabulary is `MovementAction = string`. The kick-order policy hardcodes string matches against `'load' | 'arc_peak' | 'impact' | …`. New movements (Martelo, Armada, Chapa, Compasso) will silently invent novel action strings that no validator catches. See §5.1.
- `derived_from` is a one-hop **geometric copy only**. There is no modifier grammar (rotate joint, lift knee, swap ground contact). This is the biggest blocker for both human and LLM pose authoring. See §5.2.
- Pose IDs are movement-private (`Q_CP3`, `Q_LOAD`, `Q_IMPACT`, `MLF_CP2`/`MLF_CP3`/`MLF_CP6`). They cannot be reused across the kick family, which kills the "figures as pattern language" goal. See §5.3.
- `isLegacyGingaRenderPose(pose.id)` in [src/authoring/compileUniverse.ts:308](src/authoring/compileUniverse.ts:308) is a hardcoded skip for ground-contact validation. That is a smell — legacy compatibility should not silently mean "skip skeletal validity." See §5.4.
- Pattern step `id` overrides like `pattern: { id: 'au-p1', label: 'Ginga entry' }` in [src/authoring/movements/au.ts](src/authoring/movements/au.ts) are busywork. The compiler can synthesize them; cocorinha/esquiva_de_lado/bencao already let it. The au/au_*/queixada/mlf/step_fienta/ginga recipes are over-explicit on no-op IDs. See §5.5.
- Per-checkpoint `stance:` field in recipes duplicates the pose's intrinsic stance (e.g. `{ pose: 'GINGA_RLB', action: 'base_entry', stance: 'rlb' }`). Drop it or rename it to `boundary_stance` so it has a job. See §5.6.

### `1320f5f "w"` — spec polish

Pure spec edits. ~129 lines, 16 files. It tightens the Phase 2/3 narrative and the compatibility-anchor language. Nothing wrong with it. It does not introduce or fix any code.

---

## 3. The actual goal: figures as the pattern language

The owner's framing is the right one. Restated as a target:

> **A movement is a typed sequence of (action × pose-atom × transition-metadata × annotation), composed over a small, reusable, anatomy-named library of pose atoms with a closed vocabulary of actions, and a stance trace at the boundaries.**

That sentence is the design contract. Three things follow:

1. **Pose atoms are the vocabulary.** They must be reusable across families, named for what they ARE corporeally (`CHAMBER_RIGHT_KNEE_HIGH`, `CROSS_STEP_RIGHT_TO_LEFT`, `INVERTED_TWO_HAND_SUPPORT`), not for what movement first introduced them (`Q_CP3`, `MLF_CP3`).
2. **Actions are the grammar.** `MovementAction` must be a closed string-literal union with a typed phase classification (entry / setup / load / peak / impact / recovery / exit). Movement-specific actions are extensions, not free-form strings.
3. **Recipes are the sentence.** A recipe is a tight, readable composition of vocabulary words. Reading `queixada.ts` should answer: what does Queixada do, corporeally, in 7 lines, without pose-ID jargon.

The pattern language IS the runtime when those three hold. The "pattern-language render" hinted at in [pattern-language.md](pattern-language.md) is then trivial: render a strip with action labels above and stance ribbon below. Done.

---

## 4. Why LLM-driven authoring is hard right now

**The recipe layer is already LLM-friendly enough** *if* the pose vocabulary the LLM needs already exists. An LLM can compose `defineMovement({...})` recipes from prose like "ginga right-back, esquiva, queixada arc, ginga left-back" — there's nothing exotic about that. The TS literal + closed types are a strong harness.

**The pose-atom layer is the bottleneck.** Authoring a new pose requires choosing 15 × 3D coordinates with these implicit constraints:

- bone-length consistency (a spine is the same length whether you're standing or inverted)
- ground-contact coherence (grounded ankles share a y-line)
- airborne/ground partition is a true partition (every limb accounted for)
- limb-chain coherence (knee between hip and ankle, etc.)
- stance assertion (an `rlb` pose is wider than shoulder-width with right ankle behind)

LLMs without corporeal grounding hallucinate these badly. Direct evidence: [content/movements/poses/base.json:82](content/movements/poses/base.json:82) shows `right_ankle.y = 0.5` for `GINGA_RLB` while the right foot is in `ground_contacts`. This pose only validates because [src/authoring/compileUniverse.ts:308](src/authoring/compileUniverse.ts:308) silently exempts `GINGA_RLB`/`GINGA_LLB`. A naive LLM-authored pose would inherit that fragility.

**The current recipe layer also leaks pose-ID jargon.** Look at [src/authoring/movements/queixada.ts](src/authoring/movements/queixada.ts): it references `Q_CP3`, `Q_LOAD`, `Q_IMPACT`, `Q_CP4`. None of those names tell the LLM what they are corporeally. So even at the recipe layer, an LLM has to "look up" what `Q_LOAD` means by reading coordinates. That's friction.

The plan in §5 fixes both.

---

## 5. Concrete improvements (ordered by leverage)

### 5.1 Close the action vocabulary

Currently:

```ts
// src/domain/types.ts
export type MovementAction = string;
```

Change to a string-literal union, classified by phase. Concrete proposal:

```ts
export type ActionPhase = 'entry' | 'setup' | 'load' | 'peak' | 'impact' | 'recovery' | 'exit';

export const ACTION_VOCABULARY = {
  // entry
  base_entry:        { phase: 'entry' },
  paralela:          { phase: 'entry' },
  opposite_base:     { phase: 'entry' },

  // setup
  finta:             { phase: 'setup' },
  esquiva:           { phase: 'setup' },
  evasion:           { phase: 'setup' },
  cross_step:        { phase: 'setup' },
  hand_entry:        { phase: 'setup' },
  aerial_entry:      { phase: 'setup' },

  // load
  load:              { phase: 'load' },
  chamber:           { phase: 'load' },
  lift:              { phase: 'load' },

  // peak
  arc_peak:          { phase: 'peak' },
  one_hand_peak:     { phase: 'peak' },
  aerial_peak:       { phase: 'peak' },
  inversion:         { phase: 'peak' },

  // impact
  impact:            { phase: 'impact' },
  follow_through:    { phase: 'impact' },

  // recovery
  recovery:          { phase: 'recovery' },
  hand_exit:         { phase: 'recovery' },
  one_hand_exit:     { phase: 'recovery' },
  aerial_exit:       { phase: 'recovery' },
  recovery_step:     { phase: 'recovery' },

  // exit
  base_exit:         { phase: 'exit' },
} as const satisfies Record<string, { phase: ActionPhase }>;

export type MovementAction = keyof typeof ACTION_VOCABULARY;
```

Validators then check phase order generically (entry → setup* → load* → peak → impact? → recovery* → exit) instead of hardcoding per-movement string lists in [src/authoring/compileUniverse.ts:337-356](src/authoring/compileUniverse.ts:337). The Martelo/Armada/Chapa/Compasso work becomes trivial: pick from the vocab; if you genuinely need a new action, add it to the vocab in one place with a phase, and every movement's grammar check picks it up.

This single change is the highest-leverage improvement. It makes the recipe layer self-documenting, makes new-movement authoring safe for an LLM, and replaces the bespoke per-movement validators with one generic phase-order check.

### 5.2 Pose modifiers — the missing primitive

Right now `derived_from` is a copy. Extend it to support **structured, deterministic modifiers**:

```ts
type AuthoredPoseAtom = {
  id: CanonicalPoseId;
  // ... existing fields
  derived_from?: CanonicalPoseId;
  modifiers?: PoseModifier[];
};

type PoseModifier =
  | { op: 'translate_joint'; joint: JointName; delta: Partial<Vec3> }
  | { op: 'rotate_limb'; root: JointName; tip: JointName; degrees: number; axis: 'x' | 'y' | 'z' }
  | { op: 'lift_knee'; side: 'left' | 'right'; chest_relative_height: number }
  | { op: 'extend_leg'; side: 'left' | 'right'; angle_from_hip_degrees: number }
  | { op: 'set_ground_contact'; parts: BodyPart[] }
  | { op: 'mirror_lr' }
  | { op: 'rotate_torso'; degrees: number };
```

Each modifier is a typed transform with deterministic semantics. The compiler applies them in order. The compiler still validates the resulting pose for skeletal coherence and ground-contact tolerance. The result is committed back into the generated universe as a fully-resolved 15-joint pose; the modifier list is the authored source of truth.

Why this is the right primitive:

- **LLM-author-able**: `{ op: 'lift_knee', side: 'right', chest_relative_height: 0.7 }` is something an LLM can produce reliably from prose. No 3-decimal coordinates to hallucinate.
- **Composable**: a Martelo chamber is `{ derived_from: 'STANDING_BASE', modifiers: [{ op: 'lift_knee', side: 'right', chest_relative_height: 0.7 }, { op: 'rotate_torso', degrees: 30 }] }`. Reusable across all four Martelo variants.
- **Reviewable**: the modifier list IS the corporeal description. A human or LLM can read it back in plain language.
- **Mirrorable for free**: pose-level `{ op: 'mirror_lr' }` makes `MARTELO_CHAMBER_LEFT` a one-line derivation of `MARTELO_CHAMBER_RIGHT`. This is the pose-level analogue of the movement-level `mirror_of`.

The compiler stays purely deterministic. There is no LLM in the runtime or in `npm test`. The LLM (or human) writes the modifier list during authoring; the committed universe.json is the resolved snapshot. The freshness check (`check:artifacts-fresh`) keeps it honest.

### 5.3 Rename pose atoms for anatomical reuse

`Q_CP3`, `Q_LOAD`, `Q_IMPACT`, `Q_CP4`, `MLF_CP2`, `MLF_CP3`, `MLF_CP6`, `BENCAO_IMPACT`, `BENCAO_LANDING` should migrate to anatomically-named atoms:

| Today | Target | Reused by |
| --- | --- | --- |
| `Q_CP3` | `CROSS_STEP_RIGHT_TO_LEFT` | queixada, future compasso |
| `Q_LOAD` | `KICK_LOAD_OPPOSITE_HIP` | queixada, future armada |
| `Q_IMPACT` | `KICK_IMPACT_HORIZONTAL_ARC` | queixada |
| `Q_CP4` | `KICK_PEAK_HORIZONTAL_ARC` | queixada |
| `MLF_CP2` | `STANDING_PARALLEL_PRE_KICK` | mlf, bencao, future martelo/chapa |
| `MLF_CP3` | `CHAMBER_LEFT_KNEE_FORWARD` | mlf, future martelo (front leg) |
| `MLF_CP6` | `EXTENDED_LEFT_LEG_FOLLOW_THROUGH` | mlf |
| `BENCAO_IMPACT` | `LINEAR_PUSH_KICK_IMPACT` | bencao, future pisao |

This is a non-trivial rename (touches recipes, tests, generated universe, README artifact filenames) but it converts pose atoms from movement-private fixtures into a real anatomical library. **This is the change that turns the recipe layer into a pattern language.** Reading `queixada.ts` after this rename:

```ts
sequence: [
  { pose: 'GINGA_RLB',                        action: 'base_entry' },
  { pose: 'ESQUIVA_DE_LADO',                  action: 'esquiva',    movement_ref: 'esquiva_de_lado' },
  { pose: 'CROSS_STEP_RIGHT_TO_LEFT',         action: 'cross_step' },
  { pose: 'KICK_LOAD_OPPOSITE_HIP',           action: 'load' },
  { pose: 'KICK_IMPACT_HORIZONTAL_ARC',       action: 'impact' },
  { pose: 'KICK_PEAK_HORIZONTAL_ARC',         action: 'arc_peak' },
  { pose: 'GINGA_LLB',                        action: 'base_exit' },
],
```

…is corporeal. An LLM can author this. A reader who has never seen the codebase can review this. The pattern language is the recipe.

Sequencing note: this rename does NOT have to land before §5.1 or §5.2. It can be a slow migration: §5.1 first (action vocab) → §5.2 (modifiers) → §5.3 (anatomical pose names). Each is independently shippable.

### 5.4 Replace `isLegacyGingaRenderPose` with explicit per-pose exemptions

[src/authoring/compileUniverse.ts:308](src/authoring/compileUniverse.ts:308) and [:434](src/authoring/compileUniverse.ts:434) hardcode pose-id exemptions. Replace with a typed exemption marker on the pose atom itself:

```ts
type AuthoredPoseAtom = {
  // ...
  validation_exceptions?: ValidationException[];
};

type ValidationException = {
  rule: 'ground_contact_tolerance' | 'ginga_base_width';
  reason: string; // owner-approved, dated
};
```

Each exception is documented in the JSON with a reason. The compiler reads them; no hardcoded id list. When the Ginga content-quality work in [phase-2-handoff.md](phase-2-handoff.md) §3 lands, deleting the exception is the diff that proves the fix.

### 5.5 Drop pattern-step `id` overrides; trust compiler synthesis

[src/authoring/movements/au.ts](src/authoring/movements/au.ts) explicitly writes `pattern: { id: 'au-p1', label: 'Ginga entry' }`. The compiler in [src/authoring/compileUniverse.ts:166](src/authoring/compileUniverse.ts:166) already synthesizes `${recipe.id}-p${index + 1}`. The override is the same string. Delete it everywhere; keep `pattern: { label: '...' }` only when overriding the label.

Convention going forward: **never write `pattern.id`**. Tests pin the synthesized IDs; if the synthesis ever changes, the diff is owner-reviewed.

### 5.6 Remove or rename per-checkpoint `stance:` field

In recipes, `{ pose: 'GINGA_RLB', action: 'base_entry', stance: 'rlb' }` — the `stance` is duplicated from the pose atom. The compiler doesn't actually use the recipe-level `stance` for anything except passing through to the pattern step compilation. Drop the field, OR rename it to `boundary_stance: true` to mean "this checkpoint is a stance boundary worth surfacing in the stance trace." That gives it a real job.

### 5.7 Split the compiler

[src/authoring/compileUniverse.ts](src/authoring/compileUniverse.ts) is one file with three responsibilities. Split:

- `src/authoring/compile/movement.ts` — `compileMovementRecipe`, `compileMirrorMovement`
- `src/authoring/compile/transitions.ts` — `compileTransitions`
- `src/authoring/compile/pattern.ts` — `compilePattern`
- `src/authoring/validate/grammar.ts` — `validateRecipeShape`, `validateTechniqueGrammar`, `validateMovementParity`, `validateGroundContacts`, `validateKickOrder`, `validateDoubleLoadPolicy`
- `src/authoring/compileUniverse.ts` — orchestration only (~50 lines)

This is a mechanical split. It costs nothing. It makes the next phase-aware kick-order policy easy to write because it's one focused file.

### 5.8 Add `validateRecipe(recipe, poseCatalog)` for unit-test use

Right now to test "would this recipe compile?" you have to run the full `compileUniverse(...)`. Expose a per-recipe validator so authoring tests can fail fast on a single bad recipe without setting up the whole catalog.

### 5.9 Add per-pose preview rendering

Add `npm run author:preview <pose_id>` that renders a single 220×260 SVG of one pose (front view, against the global box). This is a 30-line wrapper around `renderPoseSvgFromCanonical`. It is the corporeal review surface for new pose work — a human or an LLM-vision loop sees the figure immediately, before it gets locked into a movement strip.

### 5.10 Add corporeal description fields to poses and movements

Each pose atom and each movement gets a structured description block:

```ts
type AuthoredPoseAtom = {
  // ...
  description?: {
    body_shape: string;        // 1-2 sentences in plain language
    weight: 'left_foot' | 'right_foot' | 'both_feet' | 'hands' | 'transient';
    facing: 'forward' | 'left' | 'right' | 'inverted';
    landmarks?: string[];      // e.g. ['right_knee_chambered', 'left_arm_high_guard']
  };
};

type MovementRecipe = {
  // ...
  description?: {
    intent: string;            // 1-2 sentences: what is the move doing?
    family?: string;           // 'au', 'martelo', 'compasso' — for variant chips
    landing_intent: 'same_side' | 'opposite_side' | 'inverted_recovery' | 'cyclic';
    aliases_extended?: string[]; // for free-text resolution; broader than current `aliases`
  };
};
```

This block is the **corporeal-context layer** for both LLM authoring (read existing descriptions to learn what `chambered` means) and Phase 3 free-text resolution (token + description embedding similarity).

This is the seam to land before any ML work happens. Do not import an embedding model now; just author the descriptions. A future small embedding model (or even a simple keyword tf-idf) can use them later.

### 5.11 Add a Markdown storyboard exporter for review

Add `npm run author:storyboard <movement_id>` that emits a markdown table:

```
| ord | pose                            | action      | phase    | momentum   | required | label                |
| --- | ------------------------------- | ----------- | -------- | ---------- | -------- | -------------------- |
| 1   | GINGA_RLB                       | base_entry  | entry    | maintaining| true     | Right back           |
| 2   | KICK_LOAD_OPPOSITE_HIP          | load        | load     | creating   | true     | Load                 |
| ... |                                 |             |          |            |          |                      |
```

This is the human-and-LLM-readable contract for what the recipe means. It's the corporeal review artifact. Trivial to build; ~40 lines.

---

## 6. LLM strategy: how the model gets corporeal understanding

Concrete, near-term plan. Each step is independently shippable.

### Phase A — pose vocabulary you can compose against (no LLM needed)

1. Land §5.1 (closed action vocabulary).
2. Land §5.5/§5.6/§5.7 (recipe and compiler hygiene).
3. Land §5.10 (description fields on pose atoms and movements; just hand-author them for the existing 27 poses + 11 movements).
4. Land §5.9 (per-pose preview rendering) and §5.11 (movement storyboard exporter).

After phase A, an LLM can **compose movements from existing poses** purely from prose, because:

- pose IDs have descriptions
- actions are a closed enum the LLM can be shown
- the storyboard exporter is the LLM's review loop

This already unlocks the Phase 3 free-text-input use case: `ginga esquiva queixada au ginga` resolves not by alias matching alone, but by movement-description + alias matching with a clear fallback chain.

### Phase B — pose modifiers (LLM can extend the vocabulary)

5. Land §5.2 (pose modifiers).
6. Land §5.3 (rename pose atoms anatomically).

After phase B, an LLM can **author new pose atoms** by writing modifier sequences over named base poses. The compiler resolves them deterministically; no LLM at runtime; the freshness check keeps the universe.json honest.

For new movements (Martelo, Armada, Chapa, Compasso), the LLM workflow becomes:

1. Owner says: "Martelo front leg, lands sideways."
2. LLM proposes a recipe over the existing pose vocabulary, plus any new poses as modifier sequences over `STANDING_PARALLEL_PRE_KICK` etc.
3. CLI builds, validators check action phase order + ground contact + bone length.
4. Storyboard exporter renders a markdown review.
5. Per-pose preview renders the new poses as small SVGs.
6. Owner reviews, approves, commits.

No ML in CI. No LLM provider in the codebase. The LLM is the editor's extension; the artifacts are deterministic.

### Phase C — corporeal grounding (when it earns its keep)

7. Add a tiny embeddings index over pose `description` and movement `description.intent` (offline, committed). Lets free-text Phase 3 input resolve to movement IDs even when the user types prose like "down low and sweep across" rather than `meia_lua_de_compasso`.
8. Optionally: a vision-language review loop. Render preview SVGs for each new pose; let an LLM-vision model grade them against the pose's `description.body_shape`. This is the "did the LLM hallucinate the chamber?" check. Keep this manual / interactive; do not automate.

Phase C is opt-in and offline. The runtime stays the deterministic CLI/SVG path. ML lives in the editor, not in the user's app.

### What NOT to build for corporeal understanding

- **No CondMDI/MDM in the runtime.** That is post-MVP per [phase-3-handoff.md](phase-3-handoff.md) §9. It is also unnecessary for authoring; the modifier grammar is the right abstraction.
- **No live LLM provider in the CLI.** Authoring is editor-time.
- **No MediaPipe/video.** The owner's pattern language (front/back limb, parity, named submovements) is more abstract and more portable than landmark detection. Stick with it.
- **No "RAG over the universe."** The universe is small (27 poses, 11 movements). Plain description-field reading is enough until proven otherwise.
- **No pose-editor UI.** The modifier grammar IS the editor.

---

## 7. Phase 3 sequencia authoring — what this work unlocks

The Phase 3 MVP from [phase-3-handoff.md](phase-3-handoff.md) needs:

- free-text input → movement IDs
- variant chips for ambiguous families (Au regular/one-hand/no-hand; Martelo variants)
- stance-mismatch error UI
- whole-sequencia mirror

The improvements above unblock or simplify each:

| Phase 3 piece | Helped by |
| --- | --- |
| Free-text resolution | §5.10 description fields; §5.1 action vocabulary as a known shape; eventual §C embeddings |
| Variant chips | §5.10 `family` field on movement description; current `mirror_of` already handles left/right within a family |
| Stance-mismatch error | Already strong; benefits from §5.6 `boundary_stance` flag for clearer trace UI |
| Whole-sequencia mirror | Already works via [src/domain/mirror.ts](src/domain/mirror.ts); §5.2 `mirror_lr` modifier makes new pose families auto-mirror without dual authoring |

So Phase 3 doesn't need new domain primitives — it needs the description layer (§5.10) and the action vocabulary (§5.1) to land first so the parser/normalizer has structured ground truth to resolve against.

---

## 8. Recommended order of work

This is the punch list. Each line is independently shippable; do them in order.

1. **§5.1 close the action vocabulary.** Highest leverage. Touches recipes (rename a few action strings) + types + validators. Ship behind a regression test that the existing 11 movements still compile bit-stably.
2. **§5.5 drop pattern-step id overrides.** Trivial; mechanical.
3. **§5.6 drop or rename per-checkpoint stance field.** Trivial; mechanical.
4. **§5.7 split the compiler.** Pure refactor; keep tests green.
5. **§5.8 expose `validateRecipe`.** Small surface addition.
6. **§5.10 author description fields for all 27 poses + 11 movements.** Manual content work; do it once, get it right.
7. **§5.11 storyboard exporter.** Small CLI addition.
8. **§5.9 per-pose preview rendering.** Small CLI addition.
9. **§5.4 replace `isLegacyGingaRenderPose` with explicit pose-level exemptions.** Touches one validator + two pose atoms.
10. **§5.2 introduce pose modifiers.** Medium-large refactor; lands the modifier grammar; converts a couple of existing `derived_from` poses to demonstrate.
11. **§5.3 rename pose atoms anatomically.** Largest diff but mechanical; do this last so all downstream renames go through the modifier grammar.
12. Author the four Martelo variants + Chapa + Armada + two Compasso variants using the new pose modifier grammar and named anatomical atoms. This is the README glossary completion and the proof that the new architecture works.

After step 12, Phase 2 is genuinely complete — not by burning through 8 README rows, but by burning through them on top of an architecture that makes the next 8 trivial.

---

## 9. Things to avoid

- **Do not** turn the recipe DSL into a fluent builder. Plain object literals are the right level of abstraction for an LLM and for code review. The compiler is doing the right work; the recipes are the readable surface.
- **Do not** add a runtime LLM call. Authoring is editor-time. Runtime stays deterministic.
- **Do not** introduce a database, account system, or hosted backend before Phase 3 MVP ships and proves the local notebook is loved.
- **Do not** add real-coordinate joint editing UI. The modifier grammar is the editor; SVG previews are the review.
- **Do not** silently change `content/movements/universe.json` without regenerating it from recipes; the freshness check exists for a reason.
- **Do not** stop running `npm test`. The full pipeline (`test:pure` + `author:check` + `check:artifacts-fresh`) is the contract.

---

## 10. What this handoff explicitly does NOT change

- No code is changed in this handoff. Spec updates land alongside it; code work is the next engineer's job.
- The Phase 2/Phase 3 boundaries from [00-agent-brief.md](capoeira-sequencia-mvp/00-agent-brief.md) and [phase-3-handoff.md](phase-3-handoff.md) stand. The compatibility anchors (Ginga through Cocorinha; Bencao at five CPs) stand until owner-approved content-quality work changes them.
- The READMEs and rendered artifacts stand. None of the recommended work should regress an existing rendered figure unless the work is explicitly content-quality work.

---

## 11. Summary in one sentence

The authoring core is structurally good after `3aee36a`; the next engineer's job is to turn the recipe layer into a real pattern language by closing the action vocabulary, renaming pose atoms anatomically, and adding a deterministic pose-modifier grammar — at which point the figures themselves become the language, LLM-driven authoring becomes safe, and Phase 3 free-text composition becomes a small parser over a structured corporeal ground truth.
