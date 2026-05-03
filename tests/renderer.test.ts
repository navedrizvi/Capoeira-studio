import assert from 'node:assert/strict';
import test from 'node:test';
import { computeProjectionBox } from '../src/render/project.js';
import { renderMovementStripSvg } from '../src/render/svgRenderer.js';
import { loadUniverse } from './helpers.js';

test('front strips render panel count, width, and movement-specific aria labels for every movement', async () => {
  const universe = await loadUniverse();
  const globalBox = computeProjectionBox(universe.pose_atoms);

  for (const movement of universe.movements) {
    const poseOrder = [movement.pose_interface.entry, ...movement.pose_interface.through, movement.pose_interface.exit];
    const resolved = {
      ...movement,
      pose_atoms: poseOrder.map((poseId) => {
        const pose = universe.pose_atoms.find((candidate) => candidate.id === poseId);
        assert.ok(pose, `${movement.id} missing ${poseId}`);
        return pose;
      }),
    };
    const svg = renderMovementStripSvg(resolved, 'front', globalBox);
    const expectedWidth = poseOrder.length * 220 + (poseOrder.length - 1) * 18;

    assert.equal([...svg.matchAll(/data-panel-id="/g)].length, poseOrder.length, movement.id);
    assert.match(svg, new RegExp(`width="${expectedWidth}"`), movement.id);
    assert.match(svg, new RegExp(`aria-label="${movement.name} front view pose strip"`), movement.id);
  }
});
