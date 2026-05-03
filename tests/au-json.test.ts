import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { AU_CANONICAL_ORDER } from '../src/domain/au.js';
import { parseCapoeiraUniverseJson, parseMovementJson, resolveMovement } from '../src/domain/schema.js';
import { JOINT_NAMES } from '../src/domain/types.js';

async function loadAu() {
  return parseMovementJson(JSON.parse(await readFile('content/movements/au.json', 'utf8')));
}

async function loadUniverse() {
  return parseCapoeiraUniverseJson(JSON.parse(await readFile('content/movements/au.json', 'utf8')));
}

test('au JSON validates and keeps canonical pose order', async () => {
  const movement = await loadAu();
  assert.equal(movement.id, 'au');
  assert.deepEqual(movement.pose_atoms.map((pose) => pose.id), AU_CANONICAL_ORDER);
});

test('movement references shared pose atoms instead of embedding flat keyframes', async () => {
  const raw = JSON.parse(await readFile('content/movements/au.json', 'utf8')) as {
    pose_atoms?: unknown[];
    movements?: Array<{ canonical_poses?: unknown; pose_interface?: unknown }>;
  };
  assert.ok(Array.isArray(raw.pose_atoms));
  assert.equal(raw.movements?.[0]?.canonical_poses, undefined);
  assert.ok(raw.movements?.[0]?.pose_interface);

  const universe = await loadUniverse();
  const movement = resolveMovement(universe, 'au');
  assert.equal(movement.pose_atoms[0], universe.pose_atoms[0]);
  assert.deepEqual(movement.pose_interface, {
    entry: 'CP1',
    through: ['CP2', 'CP3', 'CP4'],
    exit: 'CP1_STEP_EXIT',
  });
  assert.deepEqual(movement.inverse.pose_interface, {
    entry: 'CP1_STEP_EXIT',
    through: ['CP4', 'CP3', 'CP2'],
    exit: 'CP1',
  });
});

test('every Au pose atom has all 15 joints', async () => {
  const movement = await loadAu();
  for (const pose of movement.pose_atoms) {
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
  const cp2 = movement.pose_atoms.find((pose) => pose.id === 'CP2');
  const cp4 = movement.pose_atoms.find((pose) => pose.id === 'CP4');
  assert.ok(cp2);
  assert.ok(cp4);

  assert.deepEqual(cp2.body.ground_contacts, ['right_hand']);
  assert.deepEqual(cp2.body.airborne_parts.sort(), ['left_hand', 'left_foot', 'right_foot'].sort());
  assert.ok(cp2.joints.right_wrist.y <= 0.05, 'CP2 should have exactly one planted hand');
  assert.ok(cp2.joints.right_wrist.x > cp2.joints.pelvis.x, 'CP2 planted hand should sit to the right of the body mass');
  assert.ok(cp2.joints.head.y > cp2.joints.right_wrist.y, 'CP2 head should be above the planted hand');
  assert.ok(cp2.joints.head.x > cp2.joints.pelvis.x, 'CP2 head should stay on the support-hand side');
  assert.ok(cp2.joints.left_wrist.x > cp2.joints.head.x, 'CP2 free hand should reach up on the same side as the head');
  assert.ok(cp2.joints.left_wrist.y > cp2.joints.head.y, 'CP2 free hand should be above the head');
  assert.ok(cp2.joints.pelvis.x < cp2.joints.right_wrist.x, 'CP2 pelvis should tip left of the planted hand');
  assert.ok(cp2.joints.left_ankle.x < cp2.joints.pelvis.x, 'CP2 first leg should sweep left of the pelvis');
  assert.ok(cp2.joints.right_ankle.x < cp2.joints.pelvis.x, 'CP2 second leg should sweep left of the pelvis');
  assert.ok(
    [cp2.joints.left_ankle.y, cp2.joints.right_ankle.y].some((y) => y > cp2.joints.pelvis.y),
    'CP2 should have one leg arcing above the pelvis',
  );
  assert.ok(
    [cp2.joints.left_ankle.y, cp2.joints.right_ankle.y].some((y) => y < cp2.joints.pelvis.y),
    'CP2 should have one leg dropping below the pelvis',
  );

  assert.deepEqual(cp4.body.ground_contacts, ['left_hand']);
  assert.deepEqual(cp4.body.airborne_parts.sort(), ['right_hand', 'left_foot', 'right_foot'].sort());
  assert.ok(cp4.joints.left_wrist.y <= 0.05, 'CP4 should have exactly one planted hand');
  assert.ok(cp4.joints.left_wrist.x < cp4.joints.pelvis.x, 'CP4 planted hand should sit left of the body mass');
  assert.ok(cp4.joints.head.y > cp4.joints.left_wrist.y, 'CP4 head should be above the planted hand');
  assert.ok(cp4.joints.head.x < cp4.joints.pelvis.x, 'CP4 head should stay opposite the swept legs');
  assert.ok(cp4.joints.right_wrist.y > cp4.joints.head.y, 'CP4 free hand should rise above the head');
  assert.ok(cp4.joints.pelvis.x > cp4.joints.left_wrist.x, 'CP4 pelvis should tip right of the planted hand');
  assert.ok(cp4.joints.left_ankle.x > cp4.joints.pelvis.x, 'CP4 first leg should sweep right of the pelvis');
  assert.ok(cp4.joints.right_ankle.x > cp4.joints.pelvis.x, 'CP4 second leg should sweep right of the pelvis');
  assert.ok(
    [cp4.joints.left_ankle.y, cp4.joints.right_ankle.y].some((y) => y > cp4.joints.pelvis.y),
    'CP4 should have one leg held above the pelvis line',
  );
  assert.ok(
    [cp4.joints.left_ankle.y, cp4.joints.right_ankle.y].some((y) => y < cp4.joints.pelvis.y),
    'CP4 should have one leg dropping below the pelvis line',
  );
});
