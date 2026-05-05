import assert from 'node:assert/strict';
import test from 'node:test';
import { resolveMovement } from '../src/domain/schema.js';
import { computeProjectionBox } from '../src/render/project.js';
import { renderMovementStripSvg } from '../src/render/svgRenderer.js';
import { loadUniverse } from './helpers.js';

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

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
