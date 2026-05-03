import assert from 'node:assert/strict';
import test from 'node:test';
import { renderMovementStripSvg } from '../src/render/svgRenderer.js';
import { loadAu } from './helpers.js';

test('front strip renders seven SVG panels', async () => {
  const movement = await loadAu();
  const svg = renderMovementStripSvg(movement, 'front');
  assert.equal([...svg.matchAll(/data-panel-id="/g)].length, 7);
});
