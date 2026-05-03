import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { AU_CANONICAL_ORDER } from '../src/domain/au.js';
import { parseCapoeiraUniverseJson, parseMovementJson, resolveMovement } from '../src/domain/schema.js';
import { JOINT_NAMES } from '../src/domain/types.js';
import { loadAu } from './helpers.js';

async function loadUniverse() {
  return parseCapoeiraUniverseJson(JSON.parse(await readFile('content/movements/universe.json', 'utf8')));
}

test('au JSON validates and keeps canonical pose order', async () => {
  const movement = await loadAu();
  assert.equal(movement.id, 'au');
  assert.deepEqual(movement.pose_atoms.map((pose) => pose.id), AU_CANONICAL_ORDER);
});

test('movement references shared pose atoms instead of embedding flat keyframes', async () => {
  const raw = JSON.parse(await readFile('content/movements/universe.json', 'utf8')) as any;
  assert.ok(Array.isArray(raw.pose_atoms));

  const universe = await loadUniverse();
  const movement = resolveMovement(universe, 'au');
  assert.equal(movement.pose_atoms[0], universe.pose_atoms.find(p => p.id === 'GINGA_RLB'));
  assert.deepEqual(movement.pose_interface, {
    entry: 'GINGA_RLB',
    through: ['AU_CP2', 'AU_CP3', 'AU_CP4', 'AU_CP5', 'AU_CP6'],
    exit: 'GINGA_RLB',
  });
});

test('structural universe parser supports cyclic oscillation movements', async () => {
  const raw = JSON.parse(await readFile('content/movements/universe.json', 'utf8')) as any;
  raw.movements[0] = {
    id: 'cyclic_test',
    name: 'Cyclic Test',
    kind: 'cyclic_oscillation',
    parameters: { direction: 'neutral', view: 'front' },
    pose_interface: { entry: 'AU_CP2', through: ['AU_CP3'], exit: 'AU_CP2' },
    rhythm_contract: 'beta_even_7',
    lineage_dialect: 'neutral_beta',
    transitions: [{ id: 'c1', from: 'AU_CP2', to: 'AU_CP3' }, { id: 'c2', from: 'AU_CP3', to: 'AU_CP2' }],
  };
  const universe = parseCapoeiraUniverseJson(raw);
  assert.equal(universe.movements[0].kind, 'cyclic_oscillation');
});

test('every Au pose atom has all 15 joints', async () => {
  const movement = await loadAu();
  for (const pose of movement.pose_atoms) {
    assert.deepEqual(Object.keys(pose.joints).sort(), [...JOINT_NAMES].sort(), pose.id);
  }
});

test('AU_CP3 and AU_CP5 match reference silhouettes', async () => {
  const movement = await loadAu();
  const cp3 = movement.pose_atoms.find(p => p.id === 'AU_CP3');
  const cp5 = movement.pose_atoms.find(p => p.id === 'AU_CP5');
  assert.ok(cp3);
  assert.ok(cp5);
  assert.deepEqual(cp3.body.ground_contacts, ['right_hand']);
  assert.deepEqual(cp5.body.ground_contacts, ['left_hand']);
});
