# Capoeira Feedback - May 3

> Status note: Current implementation source of truth is `../README.md` and `../specs/`. This file remains current for movement truthfulness feedback and named quality gates, but embedded task snippets from older spec-pack work are historical unless mirrored in `../specs/tasks.md`.

Got it. I read the README and pulled the manifests + the actual SVG geometry for the Ginga strip so I can speak to what you're showing, not just the labels. Camará, here's an honest read from both sides of the brain — the roda and the repo.

## What's working (and worth protecting)

- **Pose-atom-as-singleton, referenced by `pose_interface`** — this is the right call. In capoeira every movement begins and ends in a stance the next movement can begin from. Sharing `GINGA_RLB` / `GINGA_LLB` across `au`, `queixada`, `meia_lua_de_frente`, etc., is exactly how a mestre teaches: *"todo movimento sai da ginga e volta pra ginga."* Don't break this contract.
- **The role taxonomy** — `ginga_stance`, `evasion`, `kick_prepare`, `kick_start`, `kick_peak`, `kick_follow_through`, `kick_recovery`, `inversion`, `aerial_entry/exit`, `step_feint` — this is essentially the beginnings of a movement grammar. With a few more roles (chamber/load, pivot, contra-balance) it could become a true pattern language for capoeira pedagogy. The phase-2 `pattern-language.md` direction is the right bet.
- **Reversibility in the domain contract** (`pose_atoms ->
  reversible_movement_function -> resolved_render_view`) — capoeira is dialogic;
  every ataque has a defesa, every au has an au-de-volta. A reversible function
  over poses *should* let you generate the contra-movimento for free. Make sure
  that property is actually enforced and tested. Also each movement is currently
  going right to left, but can be opposite too from left to right (simple inverse).

## Domain problems (these are the ones a mestre will flag in 5 seconds)

### 1. The Ginga itself is wrong — it's the most visible thing in the README

Looking at [ginga manifest](output-movements/ginga/test-runs/cli-strip/manifest.json) the sequence is:

```
GINGA_RLB → COCORINHA → GINGA_LLB → COCORINHA → GINGA_RLB
```

**Cocorinha is not part of the ginga.** Cocorinha is a defensive squat evasion (its own movimento). The ginga oscillation is `RLB → paralela/base → LLB → paralela → RLB` — through a neutral upright base, not through a squat. A beginner studying this diagram would learn to bob into a squat between every step, which is exactly what a mestre spends weeks correcting out of new alunos. Replace `COCORINHA` with a `PARALELA` / `GINGA_BASE` atom. Keep the cocorinha glossary entry — just stop wiring it into the ginga flux.

### 2. The `GINGA_RLB` pose has a foot floating at hip height

Reading the actual SVG geometry of [ginga-front-strip.svg:CP1](output-movements/ginga/test-runs/cli-strip/ginga-front-strip.svg) — the right ankle is rendered at y≈190 while the floor line is at y=243. Hip is at y=194. **The "back foot" in your ginga is drawn at the same vertical height as the hip.** That's not a stylistic choice; that's the most fundamental pose in the art rendered with the foot in the air. Both feet have to plant on the ground line in ginga. Probably a rendering bug in the projection layer (front-view depth occlusion?) — but it has to be fixed before this README is shareable.

### 3. Stance width is too narrow

In the same pose, the two ankles span x≈95→129 (≈34 px) while the shoulders span x≈95→122 (≈27 px). Ginga is an *athletic stance* — feet roughly 1.5–2× shoulder width. Right now the figure looks like it's standing in a normal walk, not braced for a kick.

### 4. Kick CP ordering is kinematically reversed in two movements

[meia_lua_de_frente manifest](output-movements/meia_lua_de_frente/test-runs/cli-strip/manifest.json):
```
ord 2: MLF_CP2  "right leg step in"        kick_prepare
ord 3: MLF_CP4  "{kick} arc"               kick_peak       ← peak before lift
ord 4: MLF_CP3  "Meia Lua leg lift"        kick_start      ← lift after peak (?)
ord 5: MLF_CP6  "Meia Lua side extension"  kick_follow_through
ord 6: MLF_CP5  "Meia Lua landing"         kick_recovery
```

The leg-lift comes *after* the kick peak. That's mechanically impossible; you can't peak before you lift. The atom IDs (CP2/CP4/CP3/CP6/CP5) and ordinals are visibly out of sync. Looks like a CP-numbering refactor that left the through-list in the old order.

[queixada manifest](output-movements/queixada/test-runs/cli-strip/manifest.json) has a softer version of the same issue:
```
ord 2: ESQUIVA_DE_LADO   evasion       ← then immediately…
ord 3: Q_CP3             "cross step"  kick_prepare
ord 4: Q_LOAD            kick_start
ord 5: Q_IMPACT          kick_start
ord 6: Q_CP4             "queixada arc" kick_peak  ← peak after impact
```

Two issues:
- The cross step **is** the esquiva-like loading turn for queixada — putting an `ESQUIVA_DE_LADO` atom *and then* a cross-step is double-loading. Pick one.
- "Arc" is labeled `kick_peak` but ordered after `Q_IMPACT`. In a queixada the leg arcs *to* the impact line; the arc is the trajectory the foot travels through, peaking at the moment of strike. Either rename `Q_CP4` to `kick_recovery_arc` or move it before impact.

### 5. Bênção is missing the chamber

[bencao manifest](output-movements/bencao/test-runs/cli-strip/manifest.json) reuses `MLF_CP2` ("right leg step in") as the kick_prepare. But bênção is a push kick — its defining shape is the **knee chamber** (joelho ao peito) followed by a horizontal hip-and-foot push into the target. Without a chamber atom, the figure goes "step in → impact" and looks like a stomp instead of a thrust. Add a `BENCAO_CHAMBER` atom; that's the silhouette people recognize bênção by.

### 6. Cocorinha hand position is unanchored

The cocorinha panels show wrists at chest height (y≈162) with the squat fully sunk (feet at y=228, knees at y=213). Traditionally cocorinha hands either (a) touch the ground next to the front foot to support the weight and let you transition into a negativa or au, or (b) sit in guarda by the chin/face. Floating at the chest plane gives you neither, and it teaches an awkward arm position to anyone reading the diagram.

### 7. Front view alone won't carry kicks

For ginga, esquiva, cocorinha — front view is fine. For arc kicks (queixada, meia lua de frente, meia lua de compasso, armada) and inversions (au de uma mão, au sem mão), front view collapses the whole rotational axis into a flat smear. **Side view (perfil) should be the default for any movement with `kick_peak` or `inversion` in its role list.** A 3/4 view at 45° is a reasonable compromise if you want a single canonical projection. The infrastructure already says `generated_views: ["front"]`, so the data model is ready — it's a renderer/specs gap.

### 8. Naming nits a mestre will catch

- "Step Fienta" → **Step Finta** (a finta is a feint; "fienta" isn't a Portuguese word).
- "Bencao" → **Bênção** if you're willing to carry diacritics through the slug pipeline; otherwise note it in the label and keep slug ASCII.
- The placeholder rows for Martelo / Armada / Chapa / Meia Lua de Compasso make the glossary feel half-built. These are cornerstone regional kicks — Bimba's sequência *opens* with meia lua de compasso. Until they're rendered, the project is showcasing the long tail before the head.

## Architecture suggestions (technologist hat)

- **Add a `phase_t ∈ [0,1]` field per pose atom in a movement.** Right now ordinals tell you order but not timing. With phase_t you can interpolate between atoms (animated SVG, video tick marks, drill metronome).
- **Add a `target_anatomy` per kick** — queixada → jaw/temple, bênção → sternum, martelo → temple, chapa → torso, meia lua de compasso → head. This is essential capoeira pedagogy ("o queixo é o alvo do queixada") and trivial to encode.
- **Add a `partner_compass` direction** — frontal / diagonal / lateral / behind. Capoeira is a conversation; you can't render queixada without saying *toward whom*.
- **Enforce the reversibility property in tests.** If `apply(movement, ginga_RLB) → ginga_LLB`, then `apply_reverse(movement, ginga_LLB)` should give back `ginga_RLB`. That's the contract; lock it in tests.
- **Animated strip output.** The 7-pose strip is a great teaching artifact for stills, but capoeira *is* timing. Given the manifest already has ordinals, a `--mode animated-svg` that ticks through with CSS keyframes is low-effort/high-payoff.
- **Validate the through-list against role transitions at build time.** A simple state machine (kick_prepare → kick_start → kick_peak → kick_follow_through → kick_recovery) would have caught the MLF ordering bug automatically.

## Priority for fixing before the next share

1. The floating back foot in `GINGA_RLB` (showstopper — it's literally the first thing in the README).
2. Replace `COCORINHA` in ginga.through with `PARALELA`/`GINGA_BASE`.
3. Re-order MLF and queixada through-lists to match kick kinematics; add the role-transition validator so it can't regress.
4. Add a side-view renderer for kicks and inversions.
5. Add a `BENCAO_CHAMBER` atom.

Axé. The bones of this project are good — the role taxonomy and the pose-atom
singletons are real intellectual contributions. The gap right now is between
"renders correctly" and "renders truthfully to the art." Worth closing before
Martelo/Armada/Compasso get added on top of the same primitives.


Short answer: **yes, but as a complement, not a replacement** — and CondMDI is the much better fit of the two. Below is how I'd actually slot them in, plus the real friction.

## Where each one fits

**CondMDI (motion in-betweening from sparse constraints)** — this is almost suspiciously well-aligned with what you've already built.

Your `pose_atoms` are exactly the kind of sparse keyframes CondMDI is designed to consume. A movement's `pose_interface` (`entry → through → exit`) is, in CondMDI vocabulary, a sequence of pose+frame-index constraints with text conditioning. So:

- Author the canonical CPs by hand (mestre-curated, version-controlled, testable — keep this).
- Hand them to CondMDI as keyframes + a text prompt ("capoeira queixada starting from ginga right-leg-back, returning to ginga left-leg-back").
- It hallucinates the dense in-between frames.

This directly addresses three things I flagged earlier: no animation between stills, no timing model, and the kinematic-ordering bugs (a learned in-betweener would *fail to interpolate* MLF's reversed lift→peak ordering, which is a free validator).

**MDM (text-to-motion from scratch)** is less compelling for Capoeira Studio because:

- HumanML3D / KIT have essentially zero capoeira. Zero-shot prompts like "meia lua de compasso" will produce a generic spinning kick, not the cabeçada-down, hand-planted, compasso-leg geometry. The model doesn't know malícia.
- You'd be giving up the curated pose-atom contract — the thing that makes your project pedagogically credible — in exchange for stochastic outputs.

The right role for MDM is **as a sanity oracle**, not as the authoring path: prompt it, see what generic-human-motion thinks the move looks like, compare to your authored interpolation, flag divergences for a mestre to review.

## What this unlocks (concrete features)

1. **Animated strips.** A `--mode animated` that emits CSS-keyframed SVG or MP4 with a skeleton overlay. Same `manifest.json` as input; CondMDI fills the frames.
2. **Side / 3-quarter view, automatically.** CondMDI outputs 3D motion (HumanML3D / SMPL). Once you're in 3D, the camera projection is free — directly fixes "front view collapses arc kicks." The 2D stick-figure renderer becomes one of N projection back-ends.
3. **A "draft mode" for the long tail.** For your placeholder rows (Martelo, Armada, Chapa, Meia Lua de Compasso): author only the impact CP and the entry/exit ginga, ask CondMDI to fill the rest as a *draft*, then the mestre prunes and corrects. Goes from "blocking on hand-authoring 6 atoms per move" to "review one generated draft."
4. **Validation pipeline.** Take each authored movement, generate a CondMDI baseline from the same constraints, and compute joint-trajectory divergence. The floating-foot bug in `GINGA_RLB` would show up as a large foot-vs-floor residual; the MLF lift/peak inversion would show up as a non-monotonic knee-height curve. CI-friendly.
5. **Style variation.** Re-sample with different seeds → "ginga de Bimba" (sharp, athletic, regional) vs "ginga de Angola" (low, slow, malicious) as conditioning variants. Pedagogically powerful.

## The real friction

- **Domain gap.** HumanML3D barely contains capoeira. Zero-shot quality on Martelo / Compasso / Armada will be bad. Realistic options: (a) accept "draft quality, mestre reviews" as the workflow, (b) fine-tune on a small capoeira motion-capture set if you can get one (expensive), (c) use CondMDI strictly as an in-betweener with dense constraints, where the text condition matters less because the keyframes do most of the work. (c) is the cheapest and most defensible.
- **2D→3D lifting.** Your atoms are 2D stick figures (17-ish joints). CondMDI expects 3D SMPL-style skeletons (22 joints). You need either to (i) re-author atoms as 3D, which is the right long-term move, or (ii) lift 2D atoms via a frontal-plane assumption + an off-the-shelf 2D→3D lifter (HybrIK, MotionBERT). (i) is more work but gives you the multi-view feature for free.
- **Stochasticity vs. pedagogy.** Diffusion outputs are non-deterministic. Curricula need reproducibility. Solution: pin seeds, version generated motion artifacts (`motion-v1.bin`), regenerate only intentionally. Treat the diffusion step like a build artifact, not a runtime call.
- **Stack split.** Project is TS/Node; MDM/CondMDI are PyTorch. Cleanest separation: a Python "motion realizer" CLI that takes `manifest.json` + 3D-lifted atoms and emits `motion.json` (dense per-frame joints). The TS renderer stays unchanged in concept — it just gains a new input format.
- **Cost.** Diffusion sampling is ~seconds on GPU per movement. Run it offline at content-generation time, not at view time. Cache aggressively.

## Where I'd slot it in your architecture

A new pipeline stage between `pose_interface` and `resolved_render_view`:

```
pose_atoms (3D)            →  motion-realizer (CondMDI)  →  dense_motion.json  →  renderer (multi-view)
   ↑ mestre-authored                                          (per-frame joints)
   ↑ versioned                                                                  ↘ stick-figure SVG
   ↑ deterministic                                                                MP4 / WebGL / 3D
```

Important: the **pose-atom singletons stay sacred**. They are the contract with the mestre, the test fixtures, the citable canon. CondMDI just fills the gaps between them.

## Alternatives worth knowing about before committing

- **Pure procedural in-betweening** (SLERP on joint quaternions, Bezier on root trajectory) — deterministic, no GPU, no domain-gap problem, no "natural motion" learned prior. Surprisingly good for slow movements (ginga, esquiva). Gets ugly for ballistic kicks.
- **Robust Motion In-betweening (RMI / TS-MIB)** — older, lighter, deterministic-ish in-betweeners. Less expressive, but fewer dependencies.
- **Physics-based (IK + dynamics solver)** — gives you ground contact correctness ("did the foot really plant?") that diffusion models don't enforce. Worth pairing *after* CondMDI as a post-processor.

## My recommendation

Adopt CondMDI as an **opt-in motion-realizer stage**, scoped to two concrete features first: animated strips and side-view rendering. Don't touch the pose-atom authoring contract. Use generated motion for validation in CI even before shipping it as user output — the kinematic-ordering bugs you have today would be caught for free.

MDM I'd keep on the shelf as a research/oracle tool, not on the critical path.

Axé. The fit with CondMDI is real; the fit with MDM is mostly hype-shaped.


Sequence composition is the core.

The reason is what a capoeirista actually does. Nobody trains "Au" in isolation — they train sequencias the mestre called out: "ginga, esquiva, queixada, au, ginga." That's the unit of practice. The current product is a flashcard library for individual moves; useful, but every capoeirista already has those in their head. The unmet need is "I'm working on this combination — what does it actually look like? Do the stances even line up? Can I send this to my training partner?" Nothing else in the codebase answers that question.

And the real prize isn't the static SVG strip — it's the clip. Right now a strip is seven postcards in a row; that's reference material. A clip — even mechanical SLERP between keyframes, no CondMDI yet — is the movement. That's the difference between a glossary and a teaching tool. The first is a thing you look at; the second is a thing you study. CondMDI fill-in is the polish on top of that, not the foundation.

The order is composition → clip → CondMDI, on the same code path. Each layer makes the previous one feel finished.

What I'd put behind it, and why:

Pattern language is authoring infrastructure for the mestre. It helps you author faster once the glossary is large. There are 9 movements today; authoring isn't the bottleneck. Build it when you have 50 moves and adding the 51st takes a week. Probably a year out.

Productionize is the wrong direction until composition exists. Nobody hosts a flashcard renderer. You host a tool people use to capture and share their training — and that tool starts with composition. The natural order is composition → clip → "oh, I'd want to save and send this" → productionize. Doing it first means you'll be hosting an empty product.

Aesthetics is the trap, and it's the one I'd most strongly steer away from. Capoeira's beauty lives in motion — the jogo, the weight transfers, the flow between stances. The frozen frame is never the art. Spending time on prettier stick figures or Carybe-style illustration is taste-pleasing and product-irrelevant. The aesthetic upgrade that actually matters is animation, which is just composition + clip generation. If you ever do polish the frozen frame, defer it until a school's lineage might actually want a stylistic signature — and even then it's a side quest.

Bottom line: this project has one defining feature, and the team hasn't built it yet. Sequencia composition is the leap from "here are moves I drew" to "here is something a capoeirista wants to use." Everything else either depends on it or distracts from it.


Here's the MVP I'd ship, then what's worth considering past it, then what I'd push back on bundling.

## The MVP

The thing that makes a capoeirista open this once a week is a *notebook*. Six features, no more:

1. **Free-text input.** Paste from your notes — `ginga esquiva queixada au ginga`, or `ginga, esquiva-de-lado, quesada, au, ginga`. Aliases work (`quesada` → `queixada`, `mia lua frent` → `meia_lua_de_frente`). Punctuation-forgiving. Case-insensitive. No DSL — notes don't speak DSL. Unrecognized tokens get a "did you mean…" inline.

2. **Stitched strip with a stance trace.** Render the resolved CPs, but underneath the figure row, draw a one-line stance ribbon: `RLB → cocorinha → LLB → RLB → RLB`. That's the type signature of the sequencia made visible. Beat counts under that. Stance mismatches are loud, named, and *fixable inline*: "Queixada exits LLB; Au enters RLB — insert ginga, or mirror Au?"

3. **Mechanical clip.** SLERP between CPs, 24fps, plays once on load, replays on click. No CondMDI. Even mechanical interpolation is a step-change from postcards — the practitioner sees a body actually do the thing, not seven frozen frames.

4. **Save locally. No accounts.** `localStorage`. Name it ("Tuesday class queixada combo"), date it, see your list. The notebook *is* this. No backend, no auth, no DB. Hosting that comes after people actually have things saved.

5. **Whole-sequencia mirror.** One toggle: "show on the other side." Every capoeirista trains weak-side and strong-side; nobody wants to retype the sequencia. This is where the mirror primitive earns out — flip the whole composition, render it, no new authoring.

6. **Variant chips for ambiguous moves.** `au` has three (regular, one-hand, no-hand); `martelo` has four landings the universe will eventually carry. The strip shows a default, but each move chips out the alternates beneath. Click to swap and rerender. This also handles direction ambiguity — `queixada` from which side? Default from the previous exit stance, allow override.

That's the product. The rest is candy.

## What else is worth considering (later, in this order)

- **Stance-aware fix suggestions.** When stances don't connect, propose the smallest patch (insert ginga, mirror next move, swap variant). Conversational composition help, not just validation. Probably the second-best feature after save.
- **Side view.** Front-only hides chamber and depth. A martelo's load is invisible from the front. Side view is just another projection — cheap once 3D pose data is honest.
- **Annotations per CP.** "Mestre said keep your eyes up here." A line of text attached to one frame in one saved sequencia. Tiny feature, large pedagogical value.
- **BPM playback.** Capoeira speed varies by ritmo — Angola slow, São Bento Grande fast. The data already has rhythm contracts; expose a slider.
- **GIF / MP4 export.** Capoeiristas share on WhatsApp and Instagram, not on the web. Native share matters more than a hosted page.
- **Pedagogical sequencia library.** A handful of school-canonical starting sequencias the user can fork. Solves the cold-start "what do I type" problem.
- **Whole-sequencia speed control.** Slow-mo for study, full speed for flow. Comes free with the clip player.

## What I'd push back on bundling into the MVP

- **CondMDI fill-in.** Months-long ML detour. Mechanical SLERP gets you 80% of the perceived value at 5% of the cost. Do CondMDI when SLERP feels limiting, not before.
- **Pattern-language renderer.** Authoring aid for the mestre, not a user feature. Build it when the glossary is large enough that authoring is the bottleneck — not at 9 movements.
- **Beautiful figures.** "Better corporeal understanding" is real, but it's a separate axis from composition. Ship composition with the current renderer. Then upgrade the figure (head with a facing direction, hands with palm orientation, body silhouette for spine arc) once people are using it. The renderer upgrade is downstream of users wanting to look at the strip more carefully — and they don't yet.
- **Accounts, sharing, comments, collaboration.** No. Not until someone has saved 20 sequencias and wants to send one. Then "copy link" first, native share second, accounts last (if ever).
- **Roda mode / dialogue (two players).** Real product, way later. Needs a second-player composition model that doesn't exist yet, plus a UX for movement/counter-movement timing. v3 territory.

## On corporeal fidelity (the figure-quality question)

This isn't a product feature, it's a renderer upgrade — keep it on a separate track from composition. The current stick figure doesn't fail because it's ugly; it fails because it doesn't encode three things a capoeirista reads instinctively: **head facing**, **hand/foot orientation**, and **rough body volume** for spine arc in inversions. Adding those gets you a fight-notation-style figure (or closer to a ballet manual) without going near photorealism. Crucially, the CPs are mestre-specific — your "author-as-perfection" framing — so the figure should encode the *style* of how that mestre's body holds the pose, not a generic average.

Do composition first. Upgrade the figure when users start spending time studying individual frames in saved sequencias.

## The wow moment

Worth naming because it'll guide a hundred small decisions later. The wow moment in this product is one of:

1. A capoeirista sees their Tuesday-class sequencia play back as a clip and recognizes their own training.
2. The system catches a stance mismatch they didn't notice and offers a one-click fix.
3. They mirror their favorite sequencia and realize they never train that side.

All three depend on composition + stance + mirror — and only those. Nothing in
the "polish" or "productionize" or "pattern language" buckets gets you to a wow.
So the MVP is exactly the surface area that makes those three moments possible,
and not a feature more.


============================

TODO verify this has been completed:
# Pre-Phase 3 Cleanup Handoff

> Audience: an implementation agent that should NOT improvise. Each task below is self-contained. Execute them in order. One PR per task. If a verification step fails, stop and report.
> Authority: this doc supersedes nothing; it cleans up loose ends from the Phase 2 → Phase 3 refactor before Phase 3 implementation begins.
> Scope: bug fixes, validator tightening, doc accuracy, browser-readiness scaffolding, and test coverage. **Not** the Phase 3 MVP itself. Stop at the end of T11 and hand back to a senior.

## 0. Pre-flight

Before you start any task:

```bash
git checkout main
git pull
npm install
npm test
```

The 27 existing tests must pass. If they don't, stop and report — something is wrong with the baseline; do not try to fix it as part of these tasks.

For each task below, create a separate branch:

```bash
git checkout -b cleanup/T<n>-<short-name>
```

Push and open one PR per task. Do **not** combine tasks into a single PR. Do **not** add features beyond what each task specifies.

## 1. Order of execution

These are sequenced. Land each one before starting the next; some later tasks depend on earlier ones.

1. **T1** — Fix README trailing-newline drift in `render:readme`
2. **T2** — Split `npm test` from artifact regeneration; add freshness gate
3. **T3** — Reject `inverse` on mirrored movements
4. **T4** — Validate authored sequencias at parse time
5. **T5** — Document segment-boundary index-sharing convention
6. **T6** — Update `system-design.md`: `parameters.direction` is load-bearing
7. **T7** — Lift parser purity boundary (browser-readiness prep)
8. **T8** — Expand sequencia test coverage
9. **T9** — Shrink `lld-module-contracts.md` to behavior contracts only
10. **T10** — Add CI workflow that runs the freshness gate
11. **T11** — Write a one-page Phase 3 entry-point doc for the next agent

---

## T1 — Fix README trailing-newline drift in `render:readme`

### Problem

After `npm test` completes successfully on a clean checkout, `git status` shows `README.md` is modified — the script appends a stray trailing newline on every run. This breaks the freshness gate planned in T2.

Reproduce:

```bash
git checkout main && git pull
npm test
git diff README.md
```

You should see a single `+` line at the end of the file (a stray trailing newline). Confirm before changing anything.

### Files

- `scripts/render-readme.mjs`

### Edit

Open `scripts/render-readme.mjs`. Find the block that writes the README, around line 127–129:

```js
  await writeFile('README.md', readme, 'utf8');
  console.log('  README.md DONE');
```

Immediately **before** the `writeFile` call, normalize the trailing newlines:

```js
  readme = readme.trimEnd() + '\n';
  await writeFile('README.md', readme, 'utf8');
  console.log('  README.md DONE');
```

### Verify

```bash
npm test
git diff README.md
```

`git diff` must produce no output. If it does, the fix is wrong — do not commit until it produces no output.

### Do not

- Do not change anything else in `scripts/render-readme.mjs`.
- Do not edit `README.md` by hand. The script is now the source of truth for the glossary section.
- Do not add a `.gitattributes` line to silence the diff. Fix the script instead.

---

## T2 — Split `npm test` from artifact regeneration; add freshness gate

### Problem

`npm test` currently runs `render:readme` as part of the test pipeline ([package.json:6](package.json:6)). That means every CI run regenerates the committed artifacts. There is no check that the regenerated artifacts match what's committed — the gate that catches authoring drift in `output-movements/` and `README.md`.

### Files

- `package.json`

### Edit

Replace the `test` script and add two new scripts. The current relevant block:

```json
"test": "npm run build && node --test dist/tests && npm run render:readme",
"test:integration": "npm run build && node --test dist/tests/cli.test.js",
```

Becomes:

```json
"test": "npm run test:pure && npm run render:readme && npm run check:artifacts-fresh",
"test:pure": "npm run build && node --test dist/tests",
"test:integration": "npm run build && node --test dist/tests/cli.test.js",
"check:artifacts-fresh": "git diff --exit-code -- README.md output-movements"
```

### Verify

On a clean working tree:

```bash
npm test
```

Must exit 0 with no diff produced. Then dirty `output-movements/` deliberately:

```bash
echo " " >> output-movements/au/test-runs/cli-strip/au-front-strip.svg
npm test
```

Must exit non-zero on `check:artifacts-fresh`. Reset:

```bash
git checkout output-movements
```

### Do not

- Do not change the test runner.
- Do not move `render:readme` out of `npm test` — the gate must run after regeneration so that drift is caught the same way locally and in CI.
- Do not silence the `git diff` output — its job is to fail loudly.

---

## T3 — Reject `inverse` on mirrored movements

### Problem

A movement with `mirror_of` is fully derived from its source at resolve time. Authoring an `inverse` block on a mirrored movement is meaningless and silently ignored today. The validator at [src/domain/schema.ts:550](src/domain/schema.ts:550) skips inverse validation when `mirror_of` is present:

```ts
if (!movement.mirror_of && movement.inverse) {
  assertPoseInterfaceReferences(...)
}
```

That permits malformed authoring without warning. Tighten to reject.

### Files

- `src/domain/schema.ts`
- `tests/au-json.test.ts`

### Edit

In `assertUniverseReferences` in `src/domain/schema.ts`, immediately after the `mirror_of` self-reference check (around line 522, where it asserts the source is not itself mirrored), add:

```ts
if (movement.mirror_of && movement.inverse) {
  fail(`${path}.inverse is not allowed on a mirrored movement; the inverse is derived from the source`);
}
```

Place this so it runs **before** any other mirror-related logic that might gate on `!movement.mirror_of`.

### Test

Add to `tests/au-json.test.ts` (after the existing mirror tests):

```ts
test('universe parser rejects inverse on a mirrored movement', async () => {
  const raw = JSON.parse(await readFile('content/movements/universe.json', 'utf8')) as any;
  const queixadaLeftIndex = raw.movements.findIndex((m: { id: string }) => m.id === 'queixada_left');
  assert.notEqual(queixadaLeftIndex, -1);
  raw.movements[queixadaLeftIndex].inverse = {
    id: 'queixada_left_inverse',
    pose_interface: { entry: 'GINGA_RLB', through: [], exit: 'GINGA_RLB' },
  };

  assert.throws(
    () => parseCapoeiraUniverseJson(raw),
    /movements\[\d+\]\.inverse is not allowed on a mirrored movement/,
  );
});
```

### Verify

```bash
npm test
```

The new test must pass. The full suite must remain green.

### Do not

- Do not silently strip the `inverse` field from mirrored movements. Fail loud.
- Do not change `queixada_left` in the universe to author an inverse — the existing data is correct as-is.

---

## T4 — Validate authored sequencias at parse time

### Problem

`assertUniverseReferences` currently only checks that a sequencia's `movement_refs` exist as movement IDs ([schema.ts:582-589](src/domain/schema.ts:582)). It does not run `resolveSequencia` to confirm the stance chain actually composes. A malformed authored sequencia (stance mismatch) parses successfully and only fails at CLI invocation. This is inconsistent with how movements are validated.

### Files

- `src/domain/schema.ts`
- `tests/au-json.test.ts`

### Edit

In `src/domain/schema.ts`, add a top-of-file import:

```ts
import { resolveSequencia } from './sequencia.js';
```

Find the sequences validation loop in `assertUniverseReferences`:

```ts
universe.sequences.forEach((sequencia, index) => {
  const path = `sequences[${index}]`;
  sequencia.movement_refs.forEach((movementRef, refIndex) => {
    if (!movementIds.has(movementRef)) {
      fail(`${path}.movement_refs[${refIndex}] references missing movement ${movementRef}`);
    }
  });
});
```

Replace the body so the resolver runs:

```ts
universe.sequences.forEach((sequencia, index) => {
  const path = `sequences[${index}]`;
  sequencia.movement_refs.forEach((movementRef, refIndex) => {
    if (!movementIds.has(movementRef)) {
      fail(`${path}.movement_refs[${refIndex}] references missing movement ${movementRef}`);
    }
  });
  try {
    resolveSequencia(universe, sequencia);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    fail(`${path} does not resolve: ${message}`);
  }
});
```

**Important**: this introduces a circular import (`schema.ts` imports `sequencia.ts`, and `sequencia.ts` imports `resolveMovement` from `schema.ts`). Resolve by using a deferred import:

```ts
// At top of schema.ts, replace the static import:
// (no static import of resolveSequencia)

// Inside the universe.sequences.forEach block:
const { resolveSequencia } = await import('./sequencia.js');
```

But `assertUniverseReferences` is synchronous. Two options — pick the simpler one:

**Option A (preferred)**: move the validation into `parseCapoeiraUniverseJson` after `assertUniverseReferences` returns, so the function can `await` the dynamic import. Modify `parseCapoeiraUniverseJson` to be `async`, update its callers (`cli.ts`, `tests/helpers.ts`, `parseMovementJson`).

**Option B**: keep it sync; inline a copy of the relevant stance-check logic in `schema.ts` rather than calling `resolveSequencia`. Smaller change but duplicates the rule.

Use **Option B**. Inline check:

```ts
universe.sequences.forEach((sequencia, index) => {
  const path = `sequences[${index}]`;
  if (sequencia.movement_refs.length === 0) {
    fail(`${path}.movement_refs must have at least one entry`);
  }
  sequencia.movement_refs.forEach((movementRef, refIndex) => {
    if (!movementIds.has(movementRef)) {
      fail(`${path}.movement_refs[${refIndex}] references missing movement ${movementRef}`);
    }
  });
  // Stance-chain check.
  for (let i = 1; i < sequencia.movement_refs.length; i++) {
    const prev = resolveMovement(universe, sequencia.movement_refs[i - 1]);
    const current = resolveMovement(universe, sequencia.movement_refs[i]);
    const prevExit = prev.pose_atoms[prev.pose_atoms.length - 1].stance;
    const currentEntry = current.pose_atoms[0].stance;
    if (prevExit.id !== currentEntry.id || prevExit.ginga_side !== currentEntry.ginga_side) {
      fail(
        `${path}: stance mismatch between ${prev.id} (exits ${prevExit.id}${prevExit.ginga_side ? ':' + prevExit.ginga_side : ''}) ` +
        `and ${current.id} (entries ${currentEntry.id}${currentEntry.ginga_side ? ':' + currentEntry.ginga_side : ''})`,
      );
    }
  }
});
```

`resolveMovement` is already in scope inside `schema.ts` (the function is defined there). No import needed.

### Test

Add to `tests/au-json.test.ts`:

```ts
test('universe parser rejects authored sequencias with stance mismatches', async () => {
  const raw = JSON.parse(await readFile('content/movements/universe.json', 'utf8')) as any;
  raw.sequences = [{ id: 'bad_sequencia', movement_refs: ['queixada', 'au'] }];

  assert.throws(
    () => parseCapoeiraUniverseJson(raw),
    /sequences\[0\]: stance mismatch between queixada \(exits llb:left_back\) and au \(entries rlb:right_back\)/,
  );
});

test('universe parser rejects empty authored sequencias', async () => {
  const raw = JSON.parse(await readFile('content/movements/universe.json', 'utf8')) as any;
  raw.sequences = [{ id: 'empty', movement_refs: [] }];

  assert.throws(
    () => parseCapoeiraUniverseJson(raw),
    /sequences\[0\]\.movement_refs must have at least one entry/,
  );
});
```

### Verify

```bash
npm test
```

Both new tests pass. Full suite remains green. The existing live universe still parses (it has `sequences: []` so the new logic is a no-op for it).

### Do not

- Do not change `parseCapoeiraUniverseJson` to async. Stay synchronous.
- Do not duplicate the entire `resolveSequencia` body inside `schema.ts`. Only inline the stance-chain check.
- Do not author any sequencias into `universe.json` as part of this PR. The validation infrastructure goes in alone.

---

## T5 — Document segment-boundary index-sharing convention

### Problem

`resolveSequencia` deliberately shares an index between adjacent segments — the connector pose is both `prev.end_index` and `current.start_index` ([sequencia.ts:34](src/domain/sequencia.ts:34)). This is intentional for stance-trace highlighting but will surprise any consumer that assumes segments are disjoint (e.g. drawing dividers between segments).

The convention is currently undocumented. Fix that.

### Files

- `src/domain/sequencia.ts`
- `src/domain/types.ts`

### Edit

In `src/domain/types.ts`, find the `ResolvedSequencia` definition. Above the `movement_segments` field, add:

```ts
  // Segment ranges are inclusive on both ends and SHARE the connector index.
  // For adjacent segments [a, b] and [b, c], pose_atoms[b] is both the exit of the
  // first segment and the entry of the second. Renderers drawing dividers BETWEEN
  // segments must place the divider at start_index, not after end_index.
  movement_segments: Array<{
    movement_id: MovementId;
    start_index: number;
    end_index: number;
  }>;
```

In `src/domain/sequencia.ts`, above the `startIndex` assignment, add a one-line comment:

```ts
// Shared boundary: connector pose is both prev.end_index and current.start_index.
const startIndex = poseAtoms.length > 0 ? poseAtoms.length - 1 : 0;
```

### Verify

```bash
npm test
```

Must still pass. No behavior change.

### Do not

- Do not change the segment boundary semantics. The shared index is correct.
- Do not add a separate `connector_indices: number[]` field to the manifest. The `start_index` of segments after the first already encodes this.

---

## T6 — Update `system-design.md`: `parameters.direction` is load-bearing

### Problem

The mirror validator at [src/domain/schema.ts:524-525](src/domain/schema.ts:524) requires `movement.parameters.direction` on a mirrored movement to be the inverse of the source's direction. So `direction` is no longer decorative — it's consumed by validation.

`specs/system-design.md` does not say this. A future author touching the field will assume it's free metadata and break the validator.

### Files

- `specs/system-design.md`

### Edit

Open `specs/system-design.md`. Find the **Runtime Boundaries** table. After it, add a new subsection:

```markdown
## Movement Parameters

`Movement.parameters.direction` is one of `left_to_right`, `right_to_left`, or `neutral`. It is consumed by the universe-level validator: when `mirror_of` is set, the mirrored movement's direction must be the inverse of the source's direction (`left_to_right` ↔ `right_to_left`; `neutral` mirrors to itself). Authors changing direction must update both sides of any mirror pair.

`Movement.parameters.view` is currently always `front`. It is reserved for future side or 3/4 views and is not yet rendered.
```

### Verify

No code change. Just confirm the doc renders cleanly:

```bash
git diff specs/system-design.md
```

Read the diff. Sentence is grammatical, the file structure is preserved.

### Do not

- Do not update `parameters.direction` values in `universe.json` as part of this PR.
- Do not delete the `direction` field from any type. It is now load-bearing.

---

## T7 — Lift parser purity boundary (browser-readiness prep)

### Problem

Phase 3's notebook needs to run domain code in a browser. The parsing path (`parseCapoeiraUniverseJson`, `resolveMovement`, `resolveSequencia`, `mirrorPose`) is already pure — no `node:fs` imports. But this is not asserted, not exported as a public surface, and not tested. The next agent should not have to discover it.

### Files

- New file: `src/domain/index.ts`
- `tests/helpers.ts` (only verify imports)

### Edit

Create `src/domain/index.ts`:

```ts
// Browser-safe domain re-exports.
// Anything exported from this file MUST NOT import from `node:*`.
// The `node:fs/promises` reads happen in src/cli.ts and tests/helpers.ts only.
export { parseCapoeiraUniverseJson, resolveMovement, parseMovementJson } from './schema.js';
export { resolveSequencia } from './sequencia.js';
export { mirrorPose } from './mirror.js';
export type {
  CanonicalPose,
  CanonicalPoseId,
  CapoeiraUniverse,
  Movement,
  MovementId,
  MovementAction,
  MovementCheckpointAnnotation,
  MovementDescription,
  PoseInterface,
  ResolvedMovement,
  ResolvedSequencia,
  Sequencia,
  Stance,
  StanceId,
  Transition,
} from './types.js';
```

Add a build-time check. Create `tests/domain-purity.test.ts`:

```ts
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const FILES_THAT_MUST_BE_BROWSER_SAFE = [
  'src/domain/types.ts',
  'src/domain/schema.ts',
  'src/domain/sequencia.ts',
  'src/domain/mirror.ts',
  'src/domain/index.ts',
];

test('domain layer does not import from node:* or fs', async () => {
  for (const file of FILES_THAT_MUST_BE_BROWSER_SAFE) {
    const source = await readFile(file, 'utf8');
    assert.doesNotMatch(source, /from\s+['"]node:/, `${file} imports from node:*`);
    assert.doesNotMatch(source, /from\s+['"]fs['"]/, `${file} imports from fs`);
    assert.doesNotMatch(source, /from\s+['"]path['"]/, `${file} imports from path`);
    assert.doesNotMatch(source, /require\(['"]node:/, `${file} requires node:*`);
  }
});
```

### Verify

```bash
npm test
```

The new test must pass without modifying any domain file. If it fails, that means a `node:*` import slipped in somewhere — investigate before patching.

### Do not

- Do not add a bundler config (Vite, esbuild, etc.) in this PR. That's Phase 3's job.
- Do not refactor the CLI to use `src/domain/index.ts`. The CLI can keep importing from individual files.
- Do not delete or rewrite any domain file. This task adds two files only.

---

## T8 — Expand sequencia test coverage

### Problem

`tests/sequencia.test.ts` has three cases: `[au, au]`, `[queixada, au]` mismatch, `[queixada, queixada_left]` mirror compose. That's a starting point. Several edge cases are uncovered and will cause silent bugs in Phase 3.

### Files

- `tests/sequencia.test.ts`

### Edit

Add the following tests **after** the existing three. Do not modify the existing tests.

```ts
test('sequencia resolver rejects empty movement_refs', async () => {
  const universe = await loadUniverse();
  assert.throws(
    () => resolveSequencia(universe, { id: 'empty', movement_refs: [] }),
    /Sequencia empty must have at least one movement/,
  );
});

test('sequencia resolver returns single-movement sequencia identical to its movement', async () => {
  const universe = await loadUniverse();
  const single = resolveSequencia(universe, { id: 'single-au', movement_refs: ['au'] });
  assert.equal(single.pose_atoms.length, 7);
  assert.equal(single.movement_segments.length, 1);
  assert.deepEqual(single.movement_segments[0], { movement_id: 'au', start_index: 0, end_index: 6 });
  assert.equal(single.entry_stance, 'rlb');
  assert.equal(single.exit_stance, 'rlb');
});

test('sequencia resolver composes three different movements with shared connectors', async () => {
  const universe = await loadUniverse();
  const resolved = resolveSequencia(universe, {
    id: 'au-mlf-au',
    movement_refs: ['au', 'meia_lua_de_frente', 'au'],
  });
  // au=7, mlf=7, au=7; two connectors deduped => 7+6+6 = 19
  assert.equal(resolved.pose_atoms.length, 19);
  assert.equal(resolved.movement_segments.length, 3);
  assert.equal(resolved.movement_segments[0].end_index, resolved.movement_segments[1].start_index);
  assert.equal(resolved.movement_segments[1].end_index, resolved.movement_segments[2].start_index);
  assert.equal(resolved.entry_stance, 'rlb');
  assert.equal(resolved.exit_stance, 'rlb');
});

test('sequencia resolver allows ginga as a middle connector', async () => {
  const universe = await loadUniverse();
  const resolved = resolveSequencia(universe, {
    id: 'au-ginga-au',
    movement_refs: ['au', 'ginga', 'au'],
  });
  // au=7, ginga=5, au=7; two connectors deduped => 7+4+6 = 17
  assert.equal(resolved.pose_atoms.length, 17);
  assert.equal(resolved.entry_stance, 'rlb');
  assert.equal(resolved.exit_stance, 'rlb');
});

test('sequencia resolver mismatch error names both movements and both stances exactly', async () => {
  const universe = await loadUniverse();
  let captured: Error | null = null;
  try {
    resolveSequencia(universe, { id: 'bad', movement_refs: ['queixada', 'au'] });
  } catch (error) {
    captured = error as Error;
  }
  assert.ok(captured, 'expected throw');
  assert.match(captured.message, /queixada/);
  assert.match(captured.message, /\bau\b/);
  assert.match(captured.message, /llb:left_back/);
  assert.match(captured.message, /rlb:right_back/);
});

test('sequencia resolver throws when a movement_ref does not exist', async () => {
  const universe = await loadUniverse();
  assert.throws(
    () => resolveSequencia(universe, { id: 'unknown', movement_refs: ['nonexistent_kick'] }),
    /missing movement nonexistent_kick/,
  );
});
```

### Verify

```bash
npm test
```

All new tests pass. Existing tests still pass. The total test count goes up by 6.

### Do not

- Do not change `resolveSequencia` to make any of these tests pass — every test should pass against the current implementation. If one fails, that's a real bug; report it before proceeding.
- Do not snapshot any rendered SVG in this task. Snapshot tests come later.
- Do not add any test that depends on a movement that doesn't exist in the current `universe.json`. The above tests only use `au`, `meia_lua_de_frente`, `ginga`, `queixada`, `queixada_left`, and a deliberately invalid id.

---

## T9 — Shrink `lld-module-contracts.md` to behavior contracts only

> Historical cleanup note: the old oversized LLD contract doc is no longer part of the live spec read order. The compacted historical version lives at `specs/archive/lld-module-contracts.md`; use `../specs/system-design.md` and source types for current implementation truth.

### Problem

The old LLD module-contracts doc was overlong and restated TypeScript type definitions verbatim from `src/domain/types.ts`. Those restatements decayed as source changed.

The doc's actual value is the **behavior contract** sections — "must," "must not," "do not." Keep those. Drop the type re-statements; reference the source.

### Files

- `specs/archive/lld-module-contracts.md`

### Edit

For each LLD-N section in the doc:

1. **Delete** the `### Exports` block when it is a verbatim restatement of TypeScript code from `src/domain/*` or `src/render/*`.
2. **Replace** with a single-line link:

```markdown
### Exports

See [`src/domain/types.ts`](../../src/domain/types.ts).
```

3. **Keep** `### Behavior Contract`, `### Error Contract`, and `### Do Not` sections verbatim. Those are the actual contracts.

4. **Keep** the LLD-9 and LLD-11 sections that document JSON shape and verification commands; those have no code equivalent.

5. **Remove** any "Phase 1" / "Phase 2 Au refresh" / "Phase 2 known patterns" content that is now historical:
   - LLD-3: drop the "current Phase 1 assertions are CP1, CP2, CP3, CP4, CP1_STEP_EXIT" paragraph. Replace with: "Phase 2 Au has 7 references; see [`src/domain/schema.ts`](../../src/domain/schema.ts) for the live invariants."
   - LLD-4: delete the entire section. The Au content helper module no longer exists.
   - LLD-9: delete the "Phase 1 example" JSON. Keep only the current shape description.
   - LLD-10: shorten — pattern language is not implemented as a renderer; the historical sketch can be one paragraph linking to `specs/pattern-language.md`.

### Target

The post-edit file should be under 250 lines and contain no TypeScript blocks longer than 5 lines (those should be illustrative snippets, not full type definitions).

### Verify

```bash
wc -l specs/archive/lld-module-contracts.md
```

Read through the result top to bottom — no section should reference a function or constant that does not exist in the current `src/`. (`AU_CANONICAL_ORDER`, `assertAuCanonicalOrder`, `getAuPose`, `parseMovementJson(input, id = "au")`, `CP1`, `CP1_STEP_EXIT` are the smell words to grep for and remove.)

```bash
grep -nE 'AU_CANONICAL_ORDER|assertAuCanonicalOrder|getAuPose|CP1_STEP_EXIT' specs/archive/lld-module-contracts.md
```

Must produce no output.

### Do not

- Do not delete `### Behavior Contract` blocks. Those are the load-bearing prose.
- Do not add new behavior contracts as part of this task. This is pure cleanup.
- Do not move LLD-9 (universe JSON contract) into a separate file. Keep it in place.
- Do not rename the file. Multiple specs link to it by name.

---

## T10 — Add CI workflow that runs the freshness gate

### Problem

T2 introduced a `check:artifacts-fresh` script. It only catches drift if someone runs it. There must be a CI run on every PR that fails when artifacts are stale. The repo already has a `.github/workflows/` directory; check what's there before adding a new file.

### Files

- New file (or edit): `.github/workflows/check.yml`

### Edit

First inspect existing workflows:

```bash
ls .github/workflows/
```

If there is an existing `ci.yml` or `test.yml`, **edit it** rather than adding a new file. If there is none, create `.github/workflows/check.yml`:

```yaml
name: check

on:
  pull_request:
  push:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
      - run: npm ci
      - run: npm run test:pure
      - run: npm run render:readme
      - run: npm run check:artifacts-fresh
```

### Verify

After merging, open a deliberately drift-inducing PR (e.g. delete a line from `output-movements/au/test-runs/cli-strip/au-front-strip.svg` and commit). The CI run should fail at `check:artifacts-fresh`.

### Do not

- Do not add caching, matrix builds, or other optimizations in this PR. Keep the workflow minimal.
- Do not add a `npm test` step (which now runs render:readme on its own). The four-step sequence above is sufficient and parallels the new local script split.
- Do not delete existing workflows you find. If there's an existing CI that does something useful (e.g. typecheck), keep it; just add the freshness gate alongside.

---

## T11 — Write a one-page Phase 3 entry-point doc for the next agent

### Problem

The next agent picking up Phase 3 should not have to read 16 spec files. They need one page that says: here's the current state, here's what's already built, here are the four files that matter, here's the MVP scope.

### Files

- New file: `specs/phase-3-entry.md`

### Edit

Create `specs/phase-3-entry.md`. This is the **only** doc you write from scratch in this handoff; keep it tight (under 100 lines).

```markdown
# Phase 3 Entry Point

> Read this first. Read everything else only if this doc points at it.

## What you can assume already works

- The domain has stance, parity validation, `derived_from` pose reuse, sparse transitions, runtime mirror, and a sequencia resolver.
- The CLI renders single movements and sequencias to static SVG strips.
- `npm test` is split: `test:pure` for assertions, `render:readme` for artifacts, `check:artifacts-fresh` as the gate.
- The domain layer (`src/domain/*`) imports nothing from `node:*` and is browser-safe. Re-exports are in `src/domain/index.ts`.

## What Phase 3 builds

The Sequencia Notebook MVP:

1. Free-text sequencia input (aliases, did-you-mean).
2. Stitched strip with stance trace under it.
3. Loud, fixable stance-mismatch UI.
4. Mechanical clip player (SLERP, 24fps; no ML).
5. localStorage save/list/load.
6. Whole-sequencia mirror toggle.
7. Variant chips for ambiguous moves.

See [`phase-3-handoff.md`](phase-3-handoff.md) for full scope.

## The four files that matter

| File | What it does |
| --- | --- |
| [`src/domain/index.ts`](../src/domain/index.ts) | Browser-safe domain re-exports. Import from here, not individual files. |
| [`src/domain/schema.ts`](../src/domain/schema.ts) | `parseCapoeiraUniverseJson`, `resolveMovement`. Pure. |
| [`src/domain/sequencia.ts`](../src/domain/sequencia.ts) | `resolveSequencia`. Pure. Throws on stance mismatch. |
| [`src/domain/mirror.ts`](../src/domain/mirror.ts) | `mirrorPose`. Pure. |

## What Phase 3 must not do

- No CondMDI / ML in the runtime.
- No accounts, backend, hosted DB, auth.
- No pattern-language renderer as a user feature.
- No new movements in this phase. The universe is what it is. Add Martelo/Armada/Chapa/MLC after the notebook ships.
- No silent stance-mismatch auto-fix. Throw loud first; conversational fixes are a follow-up.

## Build order (recommended)

1. Token parser + alias normalizer (pure TS, unit-tested).
2. React/Vite SPA scaffold loading `universe.json` over HTTP.
3. Stitched-strip view using existing `renderMovementStripSvg` over a `ResolvedSequencia`.
4. Stance-trace ribbon under the strip.
5. Mismatch error UI.
6. Variant chip component.
7. Mirror toggle.
8. Clip player (separate module, deterministic SLERP).
9. localStorage persistence layer.

Each step ships independently. Do not bundle.

## Verification

`npm run test:pure` and `npm run check:artifacts-fresh` must stay green at every step.
```

### Verify

```bash
wc -l specs/phase-3-entry.md
```

Under 100 lines. Open the rendered file and confirm every link target exists.

### Do not

- Do not write more than one page. The point is to be the smallest possible entry point.
- Do not duplicate content from `phase-3-handoff.md`. Link to it.
- Do not add this file to `specs/README.md` read order yet — that's a documentation cleanup task for after Phase 3 work begins.

---

## Final acceptance criteria

After all 11 tasks land:

```bash
git checkout main && git pull
npm test
git diff --exit-code
```

All three commands must exit 0 with no output. The repo is then ready for Phase 3 to begin.

Spec file count should be unchanged (one new file, `specs/phase-3-entry.md`; no deletions). LLD doc shrunk from 635 to under 250 lines. README freshness gate runs in CI.

## Out of scope for this handoff (do not do these)

- Implementing any Phase 3 feature (notebook UI, parser, clip player, save/load).
- Authoring new movements (Martelo, Armada, Chapa, Meia Lua de Compasso, etc.).
- Fixing content-quality issues from `docs/capoeira_feedback_5_3.md` (Ginga reroute, Bencao chamber, etc.). That is Phase 2 content work, separate track.
- Beautifying the stick figure renderer.
- Adding side-view or 3D camera support.
- Anything CondMDI / ML / animation in-betweening related.
- Anything network, server, account, or database related.
- Renaming `Sequencia` or any domain type.
- Branded ID types (`CanonicalPoseId`, `MovementId`, etc. stay as `string` aliases).
- Performance optimizations or caching of `resolveMovement` / `resolveSequencia`.

If a task seems to need something on this list to land, stop and report. Don't expand scope.

## When you are done

Open one PR per task in order. Do not open T(n+1) until T(n) is merged. After T11 merges, post a summary comment on the latest PR linking all 11 PRs and confirming the three final acceptance commands pass.
