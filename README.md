# Capoeira Studio

Capoeira Studio is a local TypeScript authoring and rendering pipeline for capoeira movement diagrams. It turns small, human-authored pose atoms and movement recipes into a generated movement universe, validates the result, and renders front-view SVG pose strips for review.

Use the [Movement Glossary](#movement-glossary) to compare variants and open the pose strips.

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

**Stance / Parity** — `same` and `opposite` relate a movement’s entry and exit ginga sides. Martelo can land in paralela before its final ginga checkpoint. A sequencia checks the exit and entry stances at each join.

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

Start with `specs/README.md` for the current architecture, glossary scope, and task list.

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

- **Related strips.** Au → Au de uma mão, Au sem mão. Ginga (Paralela) → Ginga (Cocorinha).
- **Finish on the opposite Ginga side.** Queixada, Martelo - front leg - land in paralela, Martelo - front leg - land back, Chapa.
- **Available via the CLI.** Cocorinha (`cocorinha`).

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
| Martelo - front leg - land in paralela | <img src="output-movements/martelo_front_sideways/test-runs/cli-strip/martelo_front_sideways-front-strip.svg" alt="Front-leg Martelo landing in paralela before returning to ginga"> |
| Martelo - front leg - land back | <img src="output-movements/martelo_front_back/test-runs/cli-strip/martelo_front_back-front-strip.svg" alt="Front-leg Martelo ending with the kicking leg back"> |
| Martelo - back leg - land in paralela | <img src="output-movements/martelo_back_sideways/test-runs/cli-strip/martelo_back_sideways-front-strip.svg" alt="Back-leg Martelo landing in paralela before returning to ginga"> |
| Martelo - back leg - land back | <img src="output-movements/martelo_back_back/test-runs/cli-strip/martelo_back_back-front-strip.svg" alt="Back-leg Martelo ending with the kicking leg back"> |
| Chapa | <img src="output-movements/chapa/test-runs/cli-strip/chapa-front-strip.svg" alt="Front-leg Chapa landing in paralela before returning to ginga"> |
| Armada | Planned |
| Meia Lua de Compasso - two hands | Planned |
| Meia Lua de Compasso - one hand | Planned |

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
| Martelo - front leg - land in paralela | <img src="output-movements/martelo_front_sideways_left/test-runs/cli-strip/martelo_front_sideways_left-front-strip.svg" alt="Mirrored front-leg Martelo landing in paralela before returning to ginga"> |
| Martelo - front leg - land back | <img src="output-movements/martelo_front_back_left/test-runs/cli-strip/martelo_front_back_left-front-strip.svg" alt="Mirrored front-leg Martelo ending with the kicking leg back"> |
| Martelo - back leg - land in paralela | <img src="output-movements/martelo_back_sideways_left/test-runs/cli-strip/martelo_back_sideways_left-front-strip.svg" alt="Mirrored back-leg Martelo landing in paralela before returning to ginga"> |
| Martelo - back leg - land back | <img src="output-movements/martelo_back_back_left/test-runs/cli-strip/martelo_back_back_left-front-strip.svg" alt="Mirrored back-leg Martelo ending with the kicking leg back"> |
| Chapa | <img src="output-movements/chapa_left/test-runs/cli-strip/chapa_left-front-strip.svg" alt="Mirrored front-leg Chapa landing in paralela before returning to ginga"> |

### Cultural Notes

Brief capoeira-cultural and historical context for each movement above. When a new movement is added to the glossary, a translation and cultural note must be added to `MOVEMENT_META` in `scripts/render-readme.mjs` — the renderer enforces this at build time.

- **Ginga (Paralela) — the sway (from gingar, to rock) — capoeira's foundational step.** The ginga is capoeira's foundational rocking step and the rhythm-keeper of every game. It embodies the art's central cunning — never be still, never offer a fixed target — and is the phrase every other movement enters from and exits back into. The Paralela variant rests briefly with the feet parallel.
- **Ginga (Cocorinha) — ginga into the little squat.** Cocorinha means "little squat." In this variant the player drops into a low crouch as part of the ginga rhythm — a position as old as capoeira itself: low to the ground, small target, hands ready, close to the earth. Often used to rest, to disappear under an attack, or to reset the game.
- **Au — cartwheel (inversion as evasion and attack).** The aú is capoeira's signature cartwheel — simultaneously evasion, inversion, and offense. Like most of capoeira's inverted vocabulary, it descends from the Angolan engolo tradition, where upside-down postures carried ancestral and spiritual weight. Going inverted in the roda is both a practical counter and a statement: it reorders who controls the space.
- **Au de uma mão — cartwheel on one hand.** A one-handed aú. Reducing the contact to a single hand showcases leveza (lightness) and axis control, and historically this virtuosity was part of the mandinga — the trickster-magic aesthetic prized in the roda. The remaining free hand stays ready to strike or post.
- **Au sem mão — cartwheel without hands (aerial).** An aerial aú with no hand contact — a purely airborne cartwheel. A modern Regional/Contemporânea flourish that pushes capoeira's inverted vocabulary toward acrobatic spectacle while preserving the shape of the traditional aú.
- **Beija-flor — hummingbird (a suspended cartwheel-kick).** Beija-flor means "hummingbird." In capoeira it names a variant of the aú batido (cartwheel kick) in which the player seems to pause upside-down, kicking-leg extended, as if hovering. The image is the hummingbird itself: motionless speed, stillness that hides an attack.
- **Meia Lua de Frente — front half-moon (inside crescent kick).** A crescent kick whose leg traces a half-moon arc from the inside to the outside of the body. One of the first kicks taught in capoeira and the structural root of a whole crescent family — queixada is its mirror, armada its spinning extension, meia lua de compasso its inverted pivot version. The astronomy in the name is typical of capoeira's lyrical body-mechanics vocabulary.
- **Esquiva de Lado — sideways dodge (lateral evasion).** Esquiva is the capoeira family of evasions. Capoeira rarely blocks — it bends, ducks, and reappears elsewhere — and the esquiva is the defining defensive gesture that makes that possible. The lateral esquiva steps off the line of attack while keeping the ginga's swing alive.
- **Step Fienta — feint step (from finta, to feint).** A deceptive step that suggests one intention and delivers another. Not a traditional named movement but a teaching drill that isolates capoeira's core ethic of malícia — the principled use of trickery. (The target user-facing spelling is "Step Finta"; the current ID retains the legacy "Fienta" per specs/movement-glossary.md.)
- **Step Fienta - Step Forward — feint step, committing forward.** The forward-committed variant of the feint step: the same malícia, but with the feint followed by a deliberate advance that closes distance on the opponent.
- **Queixada — jaw / jawbone (strike).** An outside crescent kick named for its target — the opponent's jaw. Structurally the mirror of the meia lua de frente (it sweeps outside-to-inside instead of inside-to-outside) and one of the foundational kicks codified in Mestre Bimba's Capoeira Regional.
- **Bênção — blessing (an ironic name).** A straight front push-kick delivered with the sole of the foot, as if pushing the opponent away. The name is ironic: oral tradition records that enslaved Brazilians were made to bow and receive "blessings" from slave owners, and the kick is delivered from that same bowed posture — the forced blessing turned into a weapon that moves the one giving it.
- **Martelo - front leg - land in paralela — hammer (roundhouse) — front leg into paralela.** Martelo means "hammer" and is part of the Capoeira Regional vocabulary. This version lands in paralela, then moves the original front leg back for the next ginga.
- **Martelo - front leg - land back — hammer (roundhouse) — front leg, landing back.** The original front foot becomes the rear foot on landing. The next ginga starts on the opposite side.
- **Martelo - back leg - land in paralela — hammer (roundhouse) — back leg into paralela.** The original rear foot lands beside the support foot in paralela, then returns behind it for the next ginga.
- **Martelo - back leg - land back — hammer (roundhouse) — back leg, landing back.** The original rear foot returns behind the support foot. Ginga resumes on the starting side.
- **Chapa — plate / sole of the foot (side / push kick).** Chapa means "plate" and refers to the sole of the foot used in the straight push. Chapa and Martelo both use either the front or back leg and land in paralela or with the kicking leg back. Martelo shows all 4 combinations. Chapa shows [front leg, land in paralela](output-movements/chapa/test-runs/cli-strip/chapa-front-strip.svg) using the matching Martelo checkpoints. 3 Chapa combinations are planned.
- **Armada — armed (the body weaponized by rotation).** A full 360° spinning outside crescent kick. The name literally means "armed" — the body is turned into a weapon through the rotation itself. Also called meia-lua de costas ("back half-moon"), and one of the signature kicks of Capoeira Regional.
- **Meia Lua de Compasso - two hands — compass half-moon (two-handed support).** Named for the drafting compass: the supporting hand plants on the ground as the pivot (the compass's fixed leg) while the kicking leg swings out in a wide half-moon arc (the drawing leg). The two-handed version — both hands posted — is the teaching-standard form, and the safer, more stable entry into what is arguably capoeira's most iconic kick.
- **Meia Lua de Compasso - one hand — compass half-moon (single-hand pivot).** The single-hand variant: only one hand pivots on the ground while the kicking leg sweeps the full half-moon arc. More combative, more exposed, and more demanding of axis control than the two-handed version. Often linked back through oral tradition to rabo de arraia ("stingray's tail") and ultimately to the engolo inversion vocabulary.
