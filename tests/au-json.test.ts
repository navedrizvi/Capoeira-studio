import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { AU_CANONICAL_ORDER } from '../src/domain/au.js';
import { parseMovementJson } from '../src/domain/schema.js';
import { JOINT_NAMES } from '../src/domain/types.js';

async function loadAu() {
  return parseMovementJson(JSON.parse(await readFile('content/movements/au.json', 'utf8')));
}

test('au JSON validates and keeps canonical pose order', async () => {
  const movement = await loadAu();
  assert.equal(movement.id, 'au');
  assert.deepEqual(movement.canonical_poses.map((pose) => pose.id), AU_CANONICAL_ORDER);
});

test('every Au canonical pose has all 15 joints', async () => {
  const movement = await loadAu();
  for (const pose of movement.canonical_poses) {
    assert.deepEqual(Object.keys(pose.joints).sort(), [...JOINT_NAMES].sort(), pose.id);
  }
});

test('Au transitions connect adjacent canonical poses', async () => {
  const movement = await loadAu();
  assert.equal(movement.transitions.length, AU_CANONICAL_ORDER.length - 1);
  movement.transitions.forEach((transition, index) => {
    assert.equal(transition.from, AU_CANONICAL_ORDER[index]);
    assert.equal(transition.to, AU_CANONICAL_ORDER[index + 1]);
  });
});

test('CP2 and CP4 match the reference one-hand Au silhouettes', async () => {
  const movement = await loadAu();
  const cp2 = movement.canonical_poses.find((pose) => pose.id === 'CP2');
  const cp4 = movement.canonical_poses.find((pose) => pose.id === 'CP4');
  assert.ok(cp2);
  assert.ok(cp4);

  assert.deepEqual(cp2.body.ground_contacts, ['right_hand']);
  assert.deepEqual(cp2.body.airborne_parts.sort(), ['left_hand', 'left_foot', 'right_foot'].sort());
  assert.ok(cp2.joints.right_wrist.y <= 0.05, 'CP2 should have exactly one planted hand');
  assert.ok(cp2.joints.head.y > cp2.joints.right_wrist.y, 'CP2 head should be above the planted hand');
  assert.ok(cp2.joints.pelvis.x < cp2.joints.right_wrist.x, 'CP2 pelvis should tip left of the planted hand');
  assert.ok(cp2.joints.left_ankle.x < cp2.joints.pelvis.x, 'CP2 low leg should sweep left of the pelvis');
  assert.ok(cp2.joints.right_ankle.x < cp2.joints.pelvis.x, 'CP2 high leg should sweep left of the pelvis');
  assert.ok(cp2.joints.left_ankle.y < cp2.joints.pelvis.y, 'CP2 low leg should be below the pelvis');
  assert.ok(cp2.joints.right_ankle.y > cp2.joints.pelvis.y, 'CP2 high leg should be above the pelvis');

  assert.deepEqual(cp4.body.ground_contacts, ['left_hand']);
  assert.deepEqual(cp4.body.airborne_parts.sort(), ['right_hand', 'left_foot', 'right_foot'].sort());
  assert.ok(cp4.joints.left_wrist.y <= 0.05, 'CP4 should have exactly one planted hand');
  assert.ok(cp4.joints.head.y > cp4.joints.left_wrist.y, 'CP4 head should be above the planted hand');
  assert.ok(cp4.joints.pelvis.x > cp4.joints.left_wrist.x, 'CP4 pelvis should tip right of the planted hand');
  assert.ok(cp4.joints.left_ankle.x > cp4.joints.pelvis.x, 'CP4 high leg should sweep right of the pelvis');
  assert.ok(cp4.joints.right_ankle.x > cp4.joints.pelvis.x, 'CP4 low leg should sweep right of the pelvis');
  assert.ok(cp4.joints.left_ankle.y > cp4.joints.pelvis.y, 'CP4 high leg should be above the pelvis');
  assert.ok(cp4.joints.right_ankle.y < cp4.joints.pelvis.y, 'CP4 low leg should be below the pelvis');
});
