import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { parseMovementJson } from '../src/domain/schema.js';
import { renderMovementStripSvg } from '../src/render/svgRenderer.js';

async function loadAu() {
  return parseMovementJson(JSON.parse(await readFile('content/movements/au.json', 'utf8')));
}

test('front strip renders five SVG panels', async () => {
  const movement = await loadAu();
  const svg = renderMovementStripSvg(movement, 'front');
  assert.equal(countPanels(svg), 5);
  assert.match(svg, /data-strip-view="front"/);
});

test('renderer encodes hands, feet, arms, and legs distinctly', async () => {
  const movement = await loadAu();
  const svg = renderMovementStripSvg(movement, 'front');
  assert.match(svg, /data-part="hand"/);
  assert.match(svg, /data-part="foot"/);
  assert.match(svg, /data-limb="arm"/);
  assert.match(svg, /data-limb="leg"/);
});

function countPanels(svg: string): number {
  return [...svg.matchAll(/data-panel-id="/g)].length;
}
