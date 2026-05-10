import assert from 'node:assert/strict';
import test from 'node:test';
import { resolveMovement } from '../src/domain/schema.js';
import { computeProjectionBox } from '../src/render/project.js';
import { renderMovementStripSvg } from '../src/render/svgRenderer.js';
import { expectPresent, loadUniverse } from './helpers.js';

test('front strips render panel count, width, and movement-specific aria labels for every movement', async () => {
  const universe = await loadUniverse();
  const globalBox = computeProjectionBox(universe.pose_atoms);

  for (const movement of universe.movements) {
    const resolved = resolveMovement(universe, movement.id);
    const poseOrder = resolved.pose_atoms.map((pose) => pose.id);
    const svg = renderMovementStripSvg(resolved, 'front', globalBox);
    const expectedWidth = poseOrder.length * 220 + (poseOrder.length - 1) * 18;

    assert.equal([...svg.matchAll(/data-panel-id="/g)].length, poseOrder.length, movement.id);
    assert.match(svg, new RegExp(`width="${expectedWidth}"`), movement.id);
    assert.match(svg, new RegExp(`aria-label="${escapeRegExp(movement.name)} front view pose strip"`), movement.id);
  }
});

test('Ginga CP1 and CP3 suppress arrow display while preserving transition motion', async () => {
  const universe = await loadUniverse();
  const globalBox = computeProjectionBox(universe.pose_atoms);
  const ginga = resolveMovement(universe, 'ginga');
  const svg = renderMovementStripSvg(ginga, 'front', globalBox);
  const panels = [...svg.matchAll(/<g transform="translate\([^"]+\)" data-panel-id="[^"]+"[\s\S]*?(?=<g transform="translate\([^"]+\)" data-panel-id="[^"]+"|<\/svg>)/g)];
  const cp1 = expectPresent(panels[0], 'missing Ginga CP1 panel')[0];
  const cp3 = expectPresent(panels[2], 'missing Ginga CP3 panel')[0];

  assert.deepEqual(ginga.transitions?.[0]?.motion, { kind: 'lateral', direction: 'right' });
  assert.doesNotMatch(cp1, /class="motion-annotation"/);
  assert.doesNotMatch(cp3, /class="motion-annotation"/);
});

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
