# Capoeira Studio

Local TypeScript core for rendering capoeira pose atoms through movement functions.

Current specs live in `specs/capoeira-sequencia-mvp/`.

## Au Beta CLI

Render the beta Au stick-figure canonical poses:

```bash
npm run cli -- au
```

Render one SVG strip containing all five front-view poses:

```bash
npm run cli -- au --mode strip --out output-movements/au/manual-runs/au-single-svg
```

Render five encoded CP SVG files under a custom directory:

```bash
npm run cli -- au --mode panels --out output-movements/au/manual-runs/au-five-svgs
```

Default output:

```text
output-movements/au/au/stick-figure/
  front/
    au-cp1.svg
    au-cp2.svg
    au-cp3.svg
    au-cp4.svg
    au-cp1-step-exit.svg
  au-front-strip.svg
  manifest.json
  index.html
```

The domain data lives in `content/movements/au.json`. Pose atoms are stored once at the top level; `au` references them through a reversible `pose_interface` before the CLI resolves them for rendering.

## Movement Glossary

| Movement | Render | SVGs |
| --- | --- | --- |
| Au | <img src="output-movements/au/test-runs/cli-strip/au-front-strip.svg" alt="Au front pose strip"> | `output-movements/au/test-runs/cli-strip/au-front-strip.svg`<br>`output-movements/au/test-runs/cli-panels/front/au-cp1.svg`<br>`output-movements/au/test-runs/cli-panels/front/au-cp2.svg`<br>`output-movements/au/test-runs/cli-panels/front/au-cp3.svg`<br>`output-movements/au/test-runs/cli-panels/front/au-cp4.svg`<br>`output-movements/au/test-runs/cli-panels/front/au-cp1-step-exit.svg` |

Run tests:

```bash
npm test
```

Run only the CLI integration tests:

```bash
npm run test:integration
```

Those integration tests leave inspectable SVG artifacts under:

```text
output-movements/au/test-runs/cli-strip/
output-movements/au/test-runs/cli-panels/
```
