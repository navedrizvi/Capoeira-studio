# Phase 3 Handoff - Sequencia Notebook MVP

VISION: The product story in one line: **"What did mestre call out yesterday?"**

Every capoeirista has had this moment. You're at home, you remember a combo you trained, you can't quite place all the pieces. You scribble it in your phone notes. A week later you re-read your own notes and they don't make sense. That sequencia is gone.

The MVP stops the decay. You type what you remember. You see it play back as a body in motion. You save it. You come back to it before next class.

That's the whole pitch. Not "AI capoeira coach." Not "learn capoeira online." Not "a glossary of moves." A notebook for what you trained, that doesn't lose the movement.

## What it feels like to use

You open a URL on your phone — no signup, no login. There's an input field. You type:

```
ginga esquiva queixada au ginga
```

Below it, a strip renders as you type. Seven stick figures in a row, beat-counted, with a colored ribbon underneath showing the stance trace: `RLB → RLB → LLB → RLB → RLB`. You hit play. The body interpolates through the seven poses at 24fps over four beats. You scrub to the queixada peak. Pause.

You hit "mirror." The whole sequencia flips. You realize you never train that side.

You hit "save," name it "Tuesday queixada combo," done. It's in your local notebook. Tomorrow you open the URL, it's still there.

## The three wow moments

These are what make a capoeirista come back:

1. **Recognition.** "That's exactly what we drilled."
2. **Discovery via error.** They type something that doesn't compose. The system catches the stance mismatch, names it ("Queixada exits left-back; Au expects right-back"), and offers a one-click fix (mirror the Au, or insert a ginga). The user learns something class didn't make explicit.
3. **Mirror revelation.** They flip a favorite combo and see they've never trained the other side. Two minutes of practice they wouldn't have done otherwise.

Everything in the MVP exists to make these three moments possible, and not a feature more.

## Form factor

Mobile-first PWA. Open URL in phone browser, optionally add to home screen. localStorage holds the notebook — data lives on the device, no backend, no auth. Sharing happens through "save as image" (PNG/SVG of the strip) — the OS share sheet handles WhatsApp, where capoeira community already lives.

Desktop works fine. But assume the user is on a phone in a kitchen at 9pm after class.

## What it's not (and won't become)

- Not a social network. No follows, comments, likes, public feeds.
- Not a curriculum. No "next move to learn," no progression tracker, no certifications.
- Not a video editor. No timeline scrubbing of footage.
- Not a mestre AI. Doesn't critique form, doesn't suggest combinations.
- Not a capture app. Doesn't analyze your video.

These exclusions are load-bearing. The product is for someone who already trains. We're not replacing the room.

## What it points toward (post-MVP)

The MVP makes the smallest defensible thing real. After it ships and people use it, the natural extensions earn their place:

- **Annotations.** "On this queixada, mestre said keep your eyes up." A note pinned to a CP in a saved sequencia.
- **BPM control.** Capoeira speed varies by ritmo — slow Angola, fast São Bento Grande. The data already has rhythm contracts; expose a slider.
- **Lineage layer.** Your mestre's queixada and another mestre's queixada are different. The `lineage` system in the domain can encode that. School-canonical pose sets become a thing.
- **Two-player.** The roda. One capoeirista's exit pose conditions the other's entry. The `Dialogue` type exists; it gets built when single-player composition is loved.
- **CondMDI fill-in.** Quality layer over the mechanical clip. Months out, not the foundation.

But the MVP makes none of these promises. The MVP says: type, see, save, play, mirror, vary. That's the whole shape.

## The bet

If a capoeirista opens this once a week to capture what they trained, the product is real. If they only open it once and forget, it isn't, and no amount of feature-bloat will save it. Phase 3 is a bet on the right user moment — *the night you forget the combo* — being a moment worth showing up for.

Everything else follows from that.

Status as updated: Phase 2 is still active. Do not start Phase 3 implementation until the root `README.md` movement glossary has no blank movement rows and the shareability feedback in `docs/capoeira_feedback_5_3.md` has been addressed where it affects glossary truth.

Read this after `specs/README.md`, `specs/system-design.md`, `specs/movement-glossary.md`, and `specs/capoeira-sequencia-mvp/00-agent-brief.md`.

## 1. Current State

The runtime pipeline is:

```text
content/movements/poses/*.json + src/authoring/movements/*.ts
  -> generated content/movements/universe.json
  -> TypeScript structural validation
  -> stance/parity/reference validation
  -> ResolvedMovement or ResolvedSequencia
  -> global 3D-to-2D projection
  -> static SVG panels and strips
  -> manifest.json and index.html
  -> README glossary artifacts
```

The current universe defines 27 pose atoms and 11 movement definitions:

1. `au`
2. `au_de_uma_mao`
3. `au_sem_mao`
4. `ginga`
5. `cocorinha`
6. `meia_lua_de_frente`
7. `bencao`
8. `queixada`
9. `queixada_left`
10. `esquiva_de_lado`
11. `step_fienta`

The implementation already has the domain pieces Phase 3 needs:

- modular pose JSON plus TypeScript movement recipes
- generated `content/movements/universe.json`
- `CanonicalPose.stance`
- one-hop `derived_from`
- sparse/derived transition annotations
- `Sequencia` and `ResolvedSequencia`
- sequencia CLI output
- connector-pose deduplication
- runtime mirror support via `mirror_of`
- README artifact rendering through `npm run render:readme`

Current rendered compatibility matters: Ginga still renders with Cocorinha middle beats, and Bênção still renders as five CPs without `MLF_CP3`. Do not change those visible rows unless the remaining Phase 2 content-quality work explicitly takes them on.

## 2. Phase 2 Must Finish First

Phase 2 remaining work is not "start a browser app." It is to finish the README movement glossary list.

Pending README rows:

1. `Martelo - front leg - land sideways`
2. `Martelo - front leg - land back`
3. `Martelo - back leg - land sideways`
4. `Martelo - back leg - land back`
5. `Chapa`
6. `Armada`
7. `Meia Lua de Compasso - two hands`
8. `Meia Lua de Compasso - one hand`

Before Phase 2 closes, address these shareability feedback items from `docs/capoeira_feedback_5_3.md`:

- Future Ginga content should pass through upright `PARALELA` / `GINGA_BASE`, not Cocorinha.
- Ginga base feet should be grounded and stance width should read athletic.
- Meia Lua de Frente and Queixada pose order should be kinematically truthful.
- Queixada should not double-load unless the owner explicitly chooses that teaching path.
- Bênção chamber work needs a deliberate content revision; do not silently insert `MLF_CP3` into the current five-CP row.
- Cocorinha hands need a deliberate support or guarda position.
- User-facing labels should prefer `Step Finta` and `Bênção`; ASCII slugs may stay if needed.

## 3. Phase 3 Product Target

Phase 3 is the **Sequencia Notebook MVP**.

The user should be able to paste a training-note sequence, see whether it composes, study a stitched strip, play a simple clip, save it locally, mirror it, and swap variants. This is the leap from a movement glossary to a tool a capoeirista can actually use after class.

The Phase 3 wow moments are:

1. The user sees their class sequencia play back as a clip.
2. The system catches a stance mismatch and names the exact problem.
3. The user mirrors the whole sequencia without retyping it.

## 4. MVP Scope

### 4.1 Free-text input

Accept normal note text, not a DSL:

```text
ginga esquiva queixada au ginga
ginga, esquiva-de-lado, quesada, au, ginga
```

Requirements:

- case-insensitive
- punctuation-forgiving
- accent-tolerant where possible
- aliases for known owner shorthand such as `quesada`, `Quesada`, `mia lua frent`, and `mia lua compasso`
- inline did-you-mean feedback for unknown tokens
- no LLM provider in the MVP

### 4.2 Stitched strip with stance trace

Use the existing `ResolvedSequencia` path:

- resolve each movement
- require adjacent exit/entry stance compatibility
- collapse duplicate connector poses
- preserve movement segment boundaries
- render the stitched strip
- show a visible stance ribbon such as `RLB -> LLB -> RLB`

The mismatch path must be loud and useful:

```text
Queixada exits llb; Au enters rlb.
```

Do not silently auto-insert Ginga in the first version.

### 4.3 Mechanical clip

Build the deterministic baseline before any ML work:

- interpolate between authored CPs
- sample at 24fps
- play once on load
- replay on click
- keep static strips available

Simple interpolation is enough for the MVP. CondMDI is a later quality layer, not the foundation.

### 4.4 Local save

Save notebook entries locally:

- `localStorage`
- name
- date/time
- original input text
- resolved movement refs
- selected variants

No accounts, auth, backend, database, comments, or collaboration.

### 4.5 Whole-sequencia mirror

Add one toggle: show the entire sequencia on the other side.

Use the runtime mirror primitive. Do not author duplicate mirrored pose atoms.

### 4.6 Variant chips

Expose variants inline:

- Au: regular, one-hand, no-hand
- Martelo: front/back leg and sideways/back landing
- Meia Lua de Compasso: two hands, one hand
- Any future ambiguous family where the input token maps to more than one movement id

Default selection should prefer stance compatibility with the previous movement when that can be inferred.

## 5. Phase 3 Non-Goals

Do not bundle these into the Phase 3 MVP:

- CondMDI/MDM in-betweening
- accounts, sharing, comments, collaboration
- hosted backend or database
- broad natural-language parser
- pattern-language renderer as a user-facing feature
- figure beautification unless needed for composition readability
- side/3-quarter renderer
- GIF/MP4 export
- BPM controls
- roda/dialogue mode

These may become later work after the notebook loop is useful.

## 6. Recommended Build Order

1. Parser/normalizer for movement tokens and aliases.
2. Notebook surface around the existing CLI/domain composition path.
3. Stitched strip plus stance trace.
4. Loud stance mismatch display.
5. Variant chips.
6. Whole-sequencia mirror toggle.
7. Deterministic clip model and renderer.
8. localStorage save/list/load.
9. Acceptance tests and artifact freshness checks.

If the order changes, keep the critical path intact: composition -> visible strip -> visible clip -> local notebook.

## 7. Acceptance Tests

Phase 3 MVP is done when these pass:

- Free-text input resolves known aliases and flags unknown tokens.
- `au au` renders a connector-deduped sequencia strip.
- A stance mismatch names both movement ids and both stances.
- Variant chip selection changes the resolved movement refs and rerenders.
- Whole-sequencia mirror changes pose geometry without authored duplicate atoms.
- The clip output is deterministic for the same resolved sequencia.
- localStorage save/load preserves name, source text, movement refs, variants, and mirror state.
- Static per-movement CLI output still works.
- Static sequencia CLI output still works.

## 8. Later Roadmap

After the notebook MVP:

1. Stance-aware one-click fixes: insert Ginga, mirror next move, swap variant.
2. Side or 3/4 view for kicks and inversions.
3. CP annotations on saved sequencias.
4. BPM and rhythm playback.
5. GIF/MP4 export for WhatsApp/Instagram sharing.
6. Pedagogical sequencia library the user can fork.
7. Whole-sequencia speed control.
8. CondMDI/MDM offline quality layer.
9. Accounts/sharing only after local saves prove valuable.

## 9. CondMDI Position

CondMDI is a plausible offline in-betweening layer because the project already has sparse keyframes. It should remain optional and downstream:

```text
authored CPs
  -> deterministic clip baseline
  -> optional offline CondMDI/SMPL quality pass
  -> baked motion frames
  -> TypeScript runtime renders baked data only
```

MDM should be treated as a research oracle, not an authoring source of truth. The pose atoms stay sacred because they are the mestre-reviewed contract.

## 10. Handoff Checklist

Before starting Phase 3 implementation:

1. Confirm Phase 2 README glossary rows are complete.
2. Confirm `docs/capoeira_feedback_5_3.md` shareability issues have either been fixed or explicitly accepted by the owner.
3. Run `npm test`.
4. Run `npm run render:readme`.
5. Confirm `git diff --exit-code README.md output-movements`.
6. Read `src/domain/types.ts`, `src/domain/schema.ts`, `src/domain/sequencia.ts`, `src/domain/mirror.ts`, `src/render/svgRenderer.ts`, and `src/cli.ts`.

Then build the notebook MVP, not an unrelated app shell.

## 11. Authoring Prerequisites For Free-Text Resolution

The Phase 3 free-text input (`ginga esquiva queixada au ginga`) and variant-chip features rely on structured corporeal context that does not exist in the universe yet. Before the parser is rich enough to give "did you mean" feedback or to pick the right Au variant from prose, the authoring layer should add:

1. A closed `MovementAction` vocabulary with typed phase classification — see `llm-authoring-handoff.md` §5.1. The parser uses this as a known shape.
2. `description` blocks on movements: `intent` (1-2 sentence corporeal narration), `family` (e.g. `'au'`, `'martelo'`, `'compasso'` — drives variant chips), `landing_intent` (`same_side` / `opposite_side` / `inverted_recovery` / `cyclic`), `aliases_extended` (broader than the current `aliases`). See `llm-authoring-handoff.md` §5.10.
3. `description` blocks on pose atoms: `body_shape` (1-2 sentence narration), `weight`, `facing`, `landmarks`. Same source.

These are content edits, not architecture changes. The runtime stays deterministic. The MVP parser starts as alias matching; later it can match against `description` text using a small offline embedding without putting an ML provider in the runtime.

The variant-chip feature specifically needs the `family` field — the current data has no notion that `au`, `au_de_uma_mao`, and `au_sem_mao` are the same family. `mirror_of` covers left/right within a family, not the family relation itself. Add `family` first; the chip UI is then a simple lookup.
