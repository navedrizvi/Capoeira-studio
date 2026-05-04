# Capoeira Studio

Local TypeScript core for rendering capoeira pose atoms through movement functions.

Current specs start at `specs/README.md`. The centralized architecture doc is `specs/system-design.md`; Phase 2 planning lives in `specs/phase-2-handoff.md`, `specs/movement-glossary.md`, and `specs/pattern-language.md`.

## CLI Rendering

Render the beta Au stick-figure canonical poses:

```bash
npm run cli -- au
```

Render one SVG strip containing the current front-view pose set:

```bash
npm run cli -- au --mode strip --out output-movements/au/manual-runs/au-single-svg
```

Render encoded CP SVG files under a custom directory:

```bash
npm run cli -- au --mode panels --out output-movements/au/manual-runs/au-panels
```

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

The domain data lives in `content/movements/universe.json`. Pose atoms are stored once at the top level; movements reference them through a reversible `pose_interface` before the CLI resolves them for rendering.

Phase 2 expanded the universe to include `Ginga`, `Meia Lua de Frente`, `Queixada`, `Cocorinha`, `Esquiva de Lado`, `Step Fienta`, `Au de uma mão`, and `Au sem mão`. It now continues with Queixada rework plus placeholder glossary entries for Martelo, Armada, Chapa, and Meia Lua de Compasso.

## Movement Glossary

| Movement | Render |
| --- | --- |
| Ginga | <img src="output-movements/ginga/test-runs/cli-strip/ginga-front-strip.svg" alt="Ginga front pose strip"> |
| Au | <img src="output-movements/au/test-runs/cli-strip/au-front-strip.svg" alt="Au front pose strip"> |
| Au de uma mão | <img src="output-movements/au_de_uma_mao/test-runs/cli-strip/au_de_uma_mao-front-strip.svg" alt="Au de uma mão front pose strip"> |
| Au sem mão | <img src="output-movements/au_sem_mao/test-runs/cli-strip/au_sem_mao-front-strip.svg" alt="Au sem mão front pose strip"> |
| Meia Lua de Frente | <img src="output-movements/meia_lua_de_frente/test-runs/cli-strip/meia_lua_de_frente-front-strip.svg" alt="Meia Lua de Frente front pose strip"> |
| Esquiva de Lado | <img src="output-movements/esquiva_de_lado/test-runs/cli-strip/esquiva_de_lado-front-strip.svg" alt="Esquiva de Lado front pose strip"> |
| Step Fienta | <img src="output-movements/step_fienta/test-runs/cli-strip/step_fienta-front-strip.svg" alt="Step Fienta front pose strip"> |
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

## Full Refresh & Testing

To run the full validation pipeline (build, test, and refresh all README artifacts):

```bash
npm test
```

Normal integration tests render to system temp directories; the `npm test` pipeline is now configured to automatically trigger `render:readme` upon success. The README artifact refresh cleans its dedicated output directories before regenerating, so stale movement art does not linger beside the current manifest.

Run only the README artifact refresh:

```bash
npm run render:readme
```

Run only the CLI integration tests:

```bash
npm run test:integration
```

Manual rendered examples live under:

```text
output-movements/au/test-runs/cli-strip/
output-movements/au/test-runs/cli-panels/
```
