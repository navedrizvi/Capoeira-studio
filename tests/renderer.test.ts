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

test('front strips render reusable pose markers as plain labels', async () => {
  const universe = await loadUniverse();
  const globalBox = computeProjectionBox(universe.pose_atoms);
  const resolved = resolveMovement(universe, 'meia_lua_de_frente');
  const svg = renderMovementStripSvg(resolved, 'front', globalBox);
  const extensionPanel = svg.match(/data-panel-id="MLF_CP6"[\s\S]*?data-panel-id="MLF_CP5"/);
  const landingPanel = svg.match(/data-panel-id="MLF_CP5"[\s\S]*?data-panel-id="GINGA_RLB"/);

  assert.ok(extensionPanel);
  assert.ok(landingPanel);
  assert.match(extensionPanel[0], /data-pose-marker="optional"/);
  assert.match(extensionPanel[0], />\(optional\)</);
  assert.doesNotMatch(landingPanel[0], /data-pose-marker="optional"/);
});

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
