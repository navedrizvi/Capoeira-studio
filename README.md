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
    au-ginga-rlb.svg
    au-au-cp2.svg
    au-au-cp3.svg
    au-au-cp4.svg
    au-au-cp5.svg
    au-au-cp6.svg
  au-front-strip.svg
  manifest.json
  index.html
```

The domain data lives in `content/movements/universe.json`. Pose atoms are stored once at the top level; movements reference them through a reversible `pose_interface` before the CLI resolves them for rendering.

Phase 2 expanded the universe to include `Ginga`, `Meia Lua de Frente`, `Queixada`, `Cocorinha`, and `Esquiva Gelada`. It now continues with Queixada rework plus placeholder glossary entries for Au Sem Mao, Esquiva Gelato, Fienta Hand, Martelo, Armada, Chapa, and Meia Lua de Compasso.

## Movement Glossary

Rows without render artifacts are empty Phase 2 placeholders.

| Movement | Render | SVGs |
| --- | --- | --- |
| Au | <img src="output-movements/au/test-runs/cli-strip/au-front-strip.svg" alt="Au front pose strip"> | `output-movements/au/test-runs/cli-strip/au-front-strip.svg` |
| Ginga | <img src="output-movements/ginga/test-runs/cli-strip/ginga-front-strip.svg" alt="Ginga front pose strip"> | `output-movements/ginga/test-runs/cli-strip/ginga-front-strip.svg` |
| Meia Lua de Frente | <img src="output-movements/meia_lua_de_frente/test-runs/cli-strip/meia_lua_de_frente-front-strip.svg" alt="Meia Lua de Frente front pose strip"> | `output-movements/meia_lua_de_frente/test-runs/cli-strip/meia_lua_de_frente-front-strip.svg` |
| Queixada | <img src="output-movements/queixada/test-runs/cli-strip/queixada-front-strip.svg" alt="Queixada front pose strip"> | `output-movements/queixada/test-runs/cli-strip/queixada-front-strip.svg` |
| Au Sem Mao |  |  |
| Esquiva Gelato |  |  |
| Fienta Hand |  |  |
| Martelo |  |  |
| Armada |  |  |
| Chapa |  |  |
| Meia Lua de Compasso |  |  |

## Full Refresh & Testing

To run the full validation pipeline (build, test, and refresh all README artifacts):

```bash
npm test
```

Normal integration tests render to system temp directories; the `npm test` pipeline is now configured to automatically trigger `render:readme` upon success, ensuring the root README never points at stale movement art.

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
