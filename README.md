# Capoeira Studio

Capoeira Studio is a local TypeScript authoring and rendering pipeline for capoeira movement diagrams. It turns small, human-authored pose atoms and movement recipes into a generated movement universe, validates the result, and renders front-view SVG pose strips for review.

Start with `specs/README.md` before changing behavior. It points to the current architecture, glossary scope, and task list.

## Quick Start

```bash
npm install
npm test
npm run cli -- au --mode strip --out output-movements/au/manual-runs/cli-strip
```

Open the generated `index.html` in the output directory, or inspect the SVG strip directly.

## What It Does

- Compiles authored sources into `content/movements/universe.json`
- Validates movement structure, stance parity, action order, grounding, and artifact freshness
- Renders movement strips, individual CP panels, and simple sequencia strips
- Provides authoring helpers for movement storyboards and single-pose previews
- Keeps the README movement glossary backed by committed render artifacts

## Source Layout

- `content/movements/poses/*.json` - authored pose atoms
- `src/authoring/movements/*.ts` - authored movement, variant, and mirror recipes
- `content/movements/universe.json` - generated read model; do not hand-edit
- `src/domain/` - parser, resolver, sequencia composition, shared types
- `src/render/` - projection and SVG rendering
- `output-movements/` - committed README and manual render artifacts
- `specs/` - active architecture, glossary status, and task scope

## Domain Glossary

**Pose Atom / Canonical Pose (CP)** — A named body configuration: 15 joints in 3D space, ground contacts, stance, role. The irreducible vocabulary of the system. In capoeira, a pose is a moment of truth — the body at a specific point in a movement where the shape carries meaning. Not a frame of animation; a checkpoint of intent.

**Movement Recipe** — A typed sequence of `(action × pose)` checkpoints that describes what the body does. The grammar over the vocabulary. A recipe reads as a corporeal sentence: *enter ginga, load, arc, impact, recover, exit ginga*. The compiler derives everything else.

**Variant** — A movement that IS another movement with specific CPs replaced. Au de uma mão is Au with the peak and exit swapped for one-hand versions. The family relationship is structural, not a string tag.

**Mirror** — A full left/right geometric flip. Queixada (left) is Queixada mirrored. No duplicate authoring — the runtime derives mirrored poses from the source.

**Action Vocabulary** — A closed set of corporeal verbs classified by phase (entry → setup → load → peak → impact → recovery → exit). The grammar that makes recipes readable and validators generic. You can't invent a new action without a type-level change.

**Stance / Parity** — The composition connector. Every movement enters and exits a ginga-side state (right-leg-back or left-leg-back). `start_end_parity: 'same' | 'opposite'` is the type signature that determines whether two movements can be composed in sequence. This is the roda's logic: what can follow what.

**Sequencia** — An ordered composition of movement refs. The domain validates stance compatibility at each join, collapses shared connector poses, and produces a stance trace. A sequencia is what you trained yesterday, written down before you forget it.

**Universe** — The generated read model. All pose atoms + all compiled movements in one JSON file. The single artifact the renderer needs. Never hand-edited; always derived from source.

## Commands

Run the full contract before claiming work is done:

```bash
npm test
```

That runs unit/integration tests, checks that `content/movements/universe.json` is fresh, and checks that README render artifacts are fresh.

Common commands:

```bash
npm run build
npm run author:build
npm run author:check
npm run render:readme
npm run author:storyboard step_fienta
npm run author:preview STEP_FIENTA output-movements/manual-step-fienta.svg
npm run cli -- au --mode strip
npm run cli -- au --mode panels --out output-movements/au/manual-runs/panels
npm run cli -- --sequencia au au --mode strip
```

Command notes:

- `author:build` regenerates the committed universe from pose atoms and recipes.
- `render:readme` regenerates README glossary strips and rewrites the Movement Glossary table.
- `author:storyboard <movement_id>` prints the compiled checkpoint order, actions, phases, and labels.
- `author:preview <pose_id> [output.svg]` renders one pose atom for quick visual review.
- `cli` supports `--mode strip|panels|both`, `--out <dir>`, `--view front`, and `--sequencia <movement...>`.

Default output:

```text
output-movements/au/au/stick-figure/
  front/
    au-cp1-ginga-rlb.svg
    au-cp2-au-cp2.svg
    au-cp3-au-cp3.svg
    au-cp4-au-cp4.svg
    au-cp5-au-cp5.svg
    au-cp6-au-cp6.svg
    au-cp7-ginga-rlb.svg
  au-front-strip.svg
  manifest.json
  index.html
```

## Authoring Loop

For movement or pose changes:

1. Edit pose atoms in `content/movements/poses/*.json` or recipes in `src/authoring/movements/*.ts`.
2. Register new movement recipes in `src/authoring/movements/index.ts`.
3. Run `npm run author:build`.
4. Use `npm run author:storyboard <movement_id>` and `npm run author:preview <pose_id> [output.svg]` for review.
5. Run `npm run render:readme` when README-visible strips should change.
6. Run `npm test`.

Keep these rules close:

- Never hand-edit `content/movements/universe.json`; regenerate it.
- Do not change rendered figures during refactors.
- Keep optional and variation annotations movement-local when they only apply to one checkpoint.
- Add or update tests when changing compiler behavior, validations, or movement composition.

## Movement Glossary

Orthodox stance (RLB):

| Movement | Render |
| --- | --- |
| Ginga | <img src="output-movements/ginga/test-runs/cli-strip/ginga-front-strip.svg" alt="Ginga Paralela front pose strip"> |
| Ginga (Cocorinha) | <img src="output-movements/ginga_cocorinha/test-runs/cli-strip/ginga_cocorinha-front-strip.svg" alt="Ginga Cocorinha front pose strip"> |
| Au | <img src="output-movements/au/test-runs/cli-strip/au-front-strip.svg" alt="Au front pose strip"> |
| Au de uma mão | <img src="output-movements/au_de_uma_mao/test-runs/cli-strip/au_de_uma_mao-front-strip.svg" alt="Au de uma mão front pose strip"> |
| Au sem mão | <img src="output-movements/au_sem_mao/test-runs/cli-strip/au_sem_mao-front-strip.svg" alt="Au sem mão front pose strip"> |
| Beija-flor | <img src="output-movements/beija_flor/test-runs/cli-strip/beija_flor-front-strip.svg" alt="Beija-flor front pose strip"> |
| Meia Lua de Frente | <img src="output-movements/meia_lua_de_frente/test-runs/cli-strip/meia_lua_de_frente-front-strip.svg" alt="Meia Lua de Frente front pose strip"> |
| Esquiva de Lado | <img src="output-movements/esquiva_de_lado/test-runs/cli-strip/esquiva_de_lado-front-strip.svg" alt="Esquiva de Lado front pose strip"> |
| Step Fienta | <img src="output-movements/step_fienta/test-runs/cli-strip/step_fienta-front-strip.svg" alt="Step Fienta front pose strip"> |
| Step Fienta - Step Forward | <img src="output-movements/step_fienta_step_forward/test-runs/cli-strip/step_fienta_step_forward-front-strip.svg" alt="Step Fienta Step Forward front pose strip"> |
| Queixada | <img src="output-movements/queixada/test-runs/cli-strip/queixada-front-strip.svg" alt="Queixada front pose strip"> |
| Bênção | <img src="output-movements/bencao/test-runs/cli-strip/bencao-front-strip.svg" alt="Bencao front pose strip"> |
| Martelo - front leg - land sideways |  |
| Martelo - front leg - land back |  |
| Martelo - back leg - land sideways |  |
| Martelo - back leg - land back |  |
| Chapa |  |
| Armada |  |
| Meia Lua de Compasso - two hands |  |
| Meia Lua de Compasso - one hand |  |

Southpaw stance (LFB)- read right to left:

| Movement | Render |
| --- | --- |
| Ginga (Paralela) | <img src="output-movements/ginga_left/test-runs/cli-strip/ginga_left-front-strip.svg" alt="Ginga Paralela (left) front pose strip"> |
| Ginga (Cocorinha) | <img src="output-movements/ginga_cocorinha_left/test-runs/cli-strip/ginga_cocorinha_left-front-strip.svg" alt="Ginga Cocorinha (left) front pose strip"> |
| Au | <img src="output-movements/au_left/test-runs/cli-strip/au_left-front-strip.svg" alt="Au (left) front pose strip"> |
| Au de uma mão | <img src="output-movements/au_de_uma_mao_left/test-runs/cli-strip/au_de_uma_mao_left-front-strip.svg" alt="Au de uma mão (left) front pose strip"> |
| Au sem mão | <img src="output-movements/au_sem_mao_left/test-runs/cli-strip/au_sem_mao_left-front-strip.svg" alt="Au sem mão (left) front pose strip"> |
| Beija-flor | <img src="output-movements/beija_flor_left/test-runs/cli-strip/beija_flor_left-front-strip.svg" alt="Beija-flor (left) front pose strip"> |
| Meia Lua de Frente | <img src="output-movements/meia_lua_de_frente_left/test-runs/cli-strip/meia_lua_de_frente_left-front-strip.svg" alt="Meia Lua de Frente (left) front pose strip"> |
| Esquiva de Lado | <img src="output-movements/esquiva_de_lado_left/test-runs/cli-strip/esquiva_de_lado_left-front-strip.svg" alt="Esquiva de Lado (left) front pose strip"> |
| Step Fienta | <img src="output-movements/step_fienta_left/test-runs/cli-strip/step_fienta_left-front-strip.svg" alt="Step Fienta (left) front pose strip"> |
| Step Fienta - Step Forward | <img src="output-movements/step_fienta_step_forward_left/test-runs/cli-strip/step_fienta_step_forward_left-front-strip.svg" alt="Step Fienta Step Forward (left) front pose strip"> |
| Queixada | <img src="output-movements/queixada_left/test-runs/cli-strip/queixada_left-front-strip.svg" alt="Queixada (left) front pose strip"> |
| Bênção | <img src="output-movements/bencao_left/test-runs/cli-strip/bencao_left-front-strip.svg" alt="Bencao (left) front pose strip"> |
