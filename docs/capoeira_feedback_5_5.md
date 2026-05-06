# Capoeira Feedback — May 5

> Forward-looking design ideation. Not a green-light to ship code that contradicts Phase 2 scope. The spec updates that landed alongside this doc add cross-links; the rationale is here.
> Audience: the next senior/principal engineer who has to decide when and how to promote kinesthetic capture from "interesting idea" to "shipped pipeline."
> Scope: the 3D domain formalization that has to happen before sensor-based authoring can land, and the shape of the kinesthetic-authoring bounded context that follows.

Camará — the 5_3 feedback was about truthfulness of what's already rendered. This one is about a different question: **how do we author the next twenty movements without hand-placing 15 × 3 numbers per pose, and without lying to ourselves about what a real body does?** The answer the owner proposed — "wear sensors and become the stick figures" — is the right instinct, but it only works if we do one structural thing first.

---

## 1. The diagnosis in one paragraph

The domain is nominally 3D but functionally 2D. [`Vec3`](../src/domain/types.ts) exists and every pose carries `{x, y, z}`, but inspect `content/movements/poses/base.json` — most `z` values are `0` or aesthetic placeholders. [`src/render/project.ts:computeProjectionBox`](../src/render/project.ts) ignores `z` entirely; only `x` and `y` feed the box. [`MovementParameters.view`](../src/domain/types.ts) has one case: `'front'`. There is no world frame, no gravity vector, no floor convention, no anthropometric canon; `angles.rotation_degrees` is a scalar that is not a proper 3D rotation. Each pose lives in its own unit-space coordinate island. So when we say "3D," we mean "we carry a z field we don't use." That's the formal-2D problem, and it's the reason the meia lua de compasso feels unrenderable and the queixada arc feels flat — not because the renderer is bad, but because the source layer can't express rotation around a vertical axis. Before sensor data can land meaningfully, the domain has to accept 3D as a first-class concept.

## 2. The real insight behind "become the stick figures"

"Wear sensors so I become the stick figure" sounds like the sensor replaces the author. It shouldn't, and framing it that way will lead to the wrong architecture.

What the sensor actually does is lift the author one level up the DDD stack:

- **Today** — the author's job is (a) place 15 joints × 3 coordinates per pose atom and (b) compose those atoms into a movement via a recipe. (a) is tedious and not where the author's expertise lives.
- **With capture** — the author's job is (a) mark the checkpoints in my own take and (b) compose via recipe. Joint placement is delegated to the body.

The author still owns the semantic layer — which frame is the "peak," which frame is the "load," when `kick_prepare` stops and `kick_start` begins. That's where capoeira-truth lives, and no sensor will replace it. The sensor just eliminates the lie in the geometry layer.

This reframes what "nuance" means too. The renderer still only shows 15 joints; more nuance isn't more joints. It's *truthful ratios* (a real capoeirista's hip-knee-ankle angle during a queixada load), *truthful ground-contact timing* (which foot plants when, for how long), and critically *truthful rotation axes* — the thing that's impossible to express today because `z` is zero for every Meia Lua atom.

## 3. What "establishing the 3D domain" has to mean, concretely

Five contracts the domain has to add before any capture pipeline is worth building. Each is a pure refactor — bit-for-bit identical front-view renders are a non-negotiable invariant (see [`specs/README.md`](../specs/README.md) rule 2: "don't change rendered figures during refactors").

### 3.1 World frame

Pick the convention once, put it in code, document it:

- `+X` = right (from the capoeirista's perspective, i.e. stage-right as they face the camera)
- `+Y` = up
- `+Z` = toward the viewer (right-handed frame)
- Floor at `y = 0`
- Default facing direction: `+X` (stage-right)

Every `CanonicalPose` asserts this frame. Today the convention is implicit in the hand-placed numbers (y feels like up, z feels like zero). Make it explicit: a constant in [`src/domain/types.ts`](../src/domain/types.ts), documented on `CanonicalPose`.

### 3.2 Pelvis root transform

Add `root: { translation: Vec3, yaw_deg: number }` to `CanonicalPose`. The joint coordinates become *body-local* (pelvis-rooted); the root transform places the body in the world.

Why this matters: today, "the capoeirista is now facing 45° to the left" requires rotating all 15 joints by hand — nobody does, so rotation is inexpressible. A Meia Lua de Compasso is a spinning kick with a vertical axis; without a root yaw, you cannot author it honestly. With the root transform, the kick's rotation lives in a single scalar per keyframe.

Backwards-compatible migration: default `root = { translation: {0,0,0}, yaw_deg: 0 }` for every existing atom. Renders unchanged.

### 3.3 Anthropometric canon

A canonical skeleton: bone-length ratios relative to a unit torso (pelvis→neck = 1). Shoulder width, hip width, femur, tibia, humerus, radius — each as a ratio.

This is the bridge between *your* bone lengths (when captured) and the stick figure's bone lengths (what the renderer draws). Without a canon, retargeting silently stretches your tall knees onto a short skeleton, and the figure ends up distorted.

Today the canon is implicit — your `GINGA_RLB` happens to have a certain torso-to-femur ratio because it looked right. Make it explicit. Emit a validator that checks every atom's bone ratios against the canon within tolerance, and lock the current baseline.

### 3.4 View-aware projection

[`src/render/project.ts`](../src/render/project.ts) takes a camera: `{ view: 'front' | 'side' | 'three_quarter' | 'top' }`. The existing front-view projection stays bit-for-bit identical (the `projectPose` implementation splits into `projectFront` as a default; new views are additive).

Why before capture: side-view rendering is how you *validate* captured rotational kicks. You can't eyeball a Meia Lua de Compasso's twist axis from the front; the whole rotation collapses to a flat smear. Without side-view, captures of rotational kicks are unverifiable, and "trust the sensor" becomes the only fallback — which is the wrong direction.

This is also what the 5_3 feedback flagged (§7: "Front view alone won't carry kicks"). Doing it now serves two missions.

### 3.5 Derived ground contacts

`body.ground_contacts` becomes *computed* from joint y + velocity:

```
is_grounded(joint) :=  joint.y < FLOOR_THRESHOLD  ∧  |joint.velocity_y| < STILL_THRESHOLD
```

Today ground contacts are hand-annotated. That's fine for 9 atoms; it doesn't scale past 50, and it's the wrong authoring surface for captured data (sensors don't know which foot you meant to plant).

Backwards-compatible migration: leave the authored field, add a derived field, assert they match within tolerance in tests. When they diverge, it's a real bug (cf. 5_3 feedback §2: the floating back foot in `GINGA_RLB`).

---

Note: items 3.1–3.3 are data-model changes. 3.4 is a renderer change. 3.5 is a validator change. None of them depend on each other structurally — they can be landed in any order — but 3.2 (root transform) and 3.4 (view-aware projection) are the two that unblock the most downstream work, so prioritize those.

## 4. The kinesthetic-authoring context, in DDD terms

Once the 3D domain is honest, add a new bounded context alongside the existing **Compositional Authoring** (recipes → IR). Call it **Kinesthetic Authoring**. It produces `AuthoredPoseAtom`s that feed the same compiler — the IR contract doesn't change, the back-end doesn't change, which preserves the "refactors don't change renders" invariant.

### 4.1 New entities

- **`Take`** — one capture session. `{ id, timestamp, author, intended_movement_id, hardware: {kind, make, model}, raw_frames }`. Immutable once committed. Lives in a new `takes/` store outside the IR.
- **`PoseTrack`** — the canonicalized per-frame time series: `CanonicalPose[]` (one per frame at sensor rate, typically 30 or 60 Hz). This is the "3D domain" actually instantiated — dense, continuous, ground-truth.
- **`CheckpointMarker`** — an author-annotated `(frame_index, action, role, notes)` on a Take. This is where the author's intent enters the pipeline.
- **`PoseProvenance`** — value object on `CanonicalPose`. `{ kind: 'hand_authored' | 'captured' | 'derived', source?: { take_id, frame_index } }`. Hand-authored stays first-class — some atoms (an idealized `COCORINHA` guard) are deliberate abstractions, not real bodies.

### 4.2 New domain services

- `CanonicalizeTrack(raw_frames, canonical_skeleton) → PoseTrack` — retarget the author's real bone lengths onto the canonical skeleton, snap to the world frame, low-pass filter (Savitzky-Golay or Butterworth, ~5 Hz cutoff) to kill tremor without killing expression.
- `ExtractCheckpoints(track, markers) → AuthoredPoseAtom[]` — snapshot frames at marker timestamps, fill in stance from the nearest known-stance pose, fill in phase/role from the marker, fill provenance.
- `ProposeDerivation(atom, existing_catalog) → { derived_from, modifiers } | null` — if the extracted atom is geometrically near an existing atom, propose `derived_from` plus a `PoseModifier[]` diff instead of a new atom. Ties into the pose-modifier grammar that `specs/archive/llm-authoring-handoff.md §5.2` already plans for.
- `EnforceCorporealTruth(track) → ValidationIssue[]` — ground-contact continuity (a foot can't un-plant without a transient frame), bone-length preservation (catches retargeting bugs), pelvis-height variance bounds (catches sensor-jump bugs).

### 4.3 The critical property

**The IR does not embed tracks.** Tracks live in `takes/`; the IR only ever sees sparse `CanonicalPose` atoms with provenance pointers. The compiler and back-end don't know capture exists. This is the same discipline as the existing Compositional Authoring context — one front-end, one IR, one back-end.

## 5. Hardware trade-off

Two honest options. Don't pick both at once.

- **Single webcam + MediaPipe Pose Landmarker (BlazePose GHUM 3D).** $0. Outputs 33 3D landmarks at ~30fps. `z` is monocular-inferred, so depth is approximate — fine for ground contacts, facing, gross rotation; insufficient for precise twist axes. Ideal MVP.
- **IMU body suit (Rokoko Smartsuit ~$2.5k, Xsens ~$12k).** Outputs joint *rotations* natively, drift-corrected. Truthful z. Needed for Meia Lua de Compasso, Armada, Parafuso — anything where twist is the point.

Recommend **MediaPipe first**. The moment a Compasso capture renders wrong from the side view, that's the signal to upgrade the transducer. By then the pipeline is built and the upgrade is a driver swap, not an architecture change.

### 5.1 Positions vs rotations

Subtler schema decision: cameras give you positions, IMUs give you rotations, and your current domain is positions. Options:

1. **Positions only.** Keep the current contract. IMU data gets FK'd on ingest. Loses rotation fidelity on the way in — not great for Compasso.
2. **Rotations only.** Cleanest retargeting. Breaks every existing hand-authored atom (they don't have rotations).
3. **Rotations as source, positions as derived cache.** Store both. The renderer keeps reading positions so nothing breaks. New captures populate both. Old hand-authored atoms get a one-time rotation derivation at migration. **Recommended.**

Option 3 is the only one that lets "capture on my body, render on the canonical skeleton" work without distortion. It's a bigger schema change, but it's the right one — and it's invisible to the back-end (positions stay the rendering input).

## 6. What nuance actually buys you — and doesn't

Calibrate expectations before spending months:

**Improves**
- Ground-contact truthfulness (foot-plant timing, stance width)
- Limb proportions (canonical skeleton + anthropometric canon)
- Rotation axes (root yaw + true z) — the single biggest geometric win
- Side-view renderings (unblocks validation for rotational kicks)
- Velocity-derived `momentum` annotation (creating / maintaining / recovering stops being a guess)
- Authoring speed for the blank-glossary movements (minutes per movement vs hours)

**Doesn't improve on its own**
- The rendered stick figure is still 15 joints. Capture won't make the figure more expressive; it'll make it more *correct*.
- Facial expression, finger detail, fabric — irrelevant to the atom contract, unchanged.

**Would be a trap**
- Storing a dense 30fps track in the IR. The atom layer stays checkpoint-sparse. Tracks live in `takes/` and the IR refers to them by provenance only. Don't bloat the read model.

## 7. What I'd do first

The pragmatic sequence, scoped against the existing phase plan:

1. **Finish Phase 2** (the glossary rows: Martelo × 4, Chapa, Armada, Meia Lua de Compasso × 2). This is the explicit active scope in [`specs/README.md`](../specs/README.md). Don't let forward-looking work derail it.
2. **Phase 2.5: 3D domain formalization** (atomic tasks in [`specs/tasks.md`](../specs/tasks.md)). Pure refactor. Renders identical. Enables Phase 3 side-view and Phase 4 capture. Can be parallelized per-contract.
3. **Phase 3: Sequencia Notebook MVP** (as-planned in the current spec pack). Benefits immediately from 3.4 (view-aware projection) once 2.5 lands.
4. **Phase 4: Kinesthetic Authoring MVP.** Not active. Tasks listed in [`specs/tasks.md`](../specs/tasks.md) for when its time comes.

The killer app for capture is the blank-glossary long tail. Authoring Martelo / Armada / Compasso by hand is what's slow right now. Authoring them by *doing them and marking the checkpoints* is minutes per movement. That's the whole argument for this idea — and it happens to line up exactly with the work the spec already wants done. If Phase 2 hand-authoring feels painful on the Compasso variants specifically, that's the signal to consider pulling Phase 4 forward. Until then, don't.

## 8. Open questions I want the owner's call on

Before any Phase 4 work lands, these need answers. None of them block Phase 2.5.

1. **Captured vs hand-authored atoms — replacement or parallel?** Recommend parallel, with `PoseProvenance` distinguishing them. Some atoms are explicit abstractions and shouldn't be "corrected" by capture.
2. **Manual checkpoint segmentation, or rule-assisted?** Recommend manual-first. Rule-assist later (e.g. "peak = local maxima of lifted-foot y"). Never pure ML at this layer; the author's intent is non-negotiable.
3. **Single-author pipeline, or multi-author with lineage tagging?** MVP is single. But `PoseProvenance` should include `author` from day one so the schema doesn't churn when Mestre A's ginga and Mestre B's ginga both get captured.
4. **Sensor suit upgrade threshold.** What's the criterion for moving from MediaPipe to IMU? Recommend: when a captured rotational-kick side view fails visual validation against video ground truth by more than a specific angular tolerance (pick ~15° per joint).

Axé. The domain already has strong bones — the pose-atom singleton, the closed action vocabulary, the stance-boundary composition contract. Formalizing 3D is the next structural move, and kinesthetic authoring is what that unlocks. Do them in that order.
