# Capoeira Studio

Local TypeScript core for rendering canonical capoeira movement poses.

Current specs live in `specs/capoeira-sequencia-mvp/`.

## Au Beta CLI

Render the beta Au stick-figure canonical poses:

```bash
npm run cli -- au
```

Render one SVG strip containing all five front-view poses:

```bash
npm run cli -- au --mode strip --out exports/au-single
```

Render five encoded CP SVG files under a custom directory:

```bash
npm run cli -- au --mode panels --out exports/au-five-cps
```

Default output:

```text
exports/au/stick-figure/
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

The movement data lives in `content/movements/au.json`. The CLI validates the encoded movement before rendering.

## Movement Glossary

| Movement | Render |
| --- | --- |
| Au | <img src="output-movements/au/test-runs/cli-strip/au-front-strip.svg" alt="Au front pose strip"> |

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
exports/test-runs/cli-strip/
exports/test-runs/cli-panels/
```
