import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { AU_CANONICAL_ORDER } from '../src/domain/au.js';
import { parseCapoeiraUniverseJson, resolveMovement } from '../src/domain/schema.js';
import { JOINT_NAMES } from '../src/domain/types.js';
import { loadAu, loadUniverse } from './helpers.js';

const EXPECTED_MOVEMENT_POSE_ORDERS = new Map([
  ['au', ['GINGA_RLB', 'AU_CP2', 'AU_CP3', 'AU_CP4', 'AU_CP5', 'AU_CP6', 'GINGA_RLB']],
  ['au_de_uma_mao', ['GINGA_RLB', 'AU_CP2', 'AU_CP3', 'AU_DE_UMA_MAO_CP4', 'AU_DE_UMA_MAO_CP5', 'AU_CP6', 'GINGA_RLB']],
  ['au_sem_mao', ['GINGA_RLB', 'AU_CP2', 'AU_SEM_MAO_CP3', 'AU_SEM_MAO_CP4', 'AU_SEM_MAO_CP5', 'AU_CP6', 'GINGA_RLB']],
  ['ginga', ['GINGA_RLB', 'COCORINHA', 'GINGA_LLB', 'COCORINHA', 'GINGA_RLB']],
  ['cocorinha', ['AU_CP2', 'COCORINHA', 'AU_CP2']],
  ['meia_lua_de_frente', ['GINGA_RLB', 'MLF_CP2', 'MLF_CP4', 'MLF_CP3', 'MLF_CP6', 'MLF_CP5', 'GINGA_RLB']],
  ['bencao', ['GINGA_RLB', 'MLF_CP2', 'BENCAO_IMPACT', 'BENCAO_LANDING', 'GINGA_RLB']],
  ['queixada', ['GINGA_RLB', 'ESQUIVA_DE_LADO', 'Q_CP3', 'Q_LOAD', 'Q_IMPACT', 'Q_CP4', 'GINGA_LLB']],
  ['esquiva_de_lado', ['GINGA_RLB', 'ESQUIVA_DE_LADO', 'GINGA_RLB']],
  ['step_fienta', ['GINGA_RLB', 'STEP_FIENTA', 'ESQUIVA_DE_LADO', 'STEP_FIENTA_BACK', 'GINGA_RLB']],
] as const);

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

test('current movement universe resolves expected pose and transition chains', async () => {
  const universe = await loadUniverse();
  assert.deepEqual(universe.movements.map((movement) => movement.id), [...EXPECTED_MOVEMENT_POSE_ORDERS.keys()]);

  for (const [movementId, expectedPoseOrder] of EXPECTED_MOVEMENT_POSE_ORDERS) {
    const movement = resolveMovement(universe, movementId);
    assert.deepEqual(movement.pose_atoms.map((pose) => pose.id), expectedPoseOrder, movementId);
    assert.equal(movement.transitions.length, expectedPoseOrder.length - 1, movementId);
    movement.transitions.forEach((transition, index) => {
      assert.equal(transition.from, expectedPoseOrder[index], `${movementId} transition ${index + 1} from`);
      assert.equal(transition.to, expectedPoseOrder[index + 1], `${movementId} transition ${index + 1} to`);
    });
  }
});

test('pose markers identify reusable optional and variation beats', async () => {
  const universe = await loadUniverse();
  const meiaLua = resolveMovement(universe, 'meia_lua_de_frente');
  const renderedCp5 = meiaLua.pose_atoms[4];
  const landing = meiaLua.pose_atoms.find((pose) => pose.id === 'MLF_CP5');

  assert.equal(renderedCp5.id, 'MLF_CP6');
  assert.deepEqual(renderedCp5.markers, [{ kind: 'optional', label: undefined, notes: undefined }]);
  assert.ok(landing);
  assert.deepEqual(landing.markers, []);
});

test('Step Fienta CP2 uses the right-leg step-in silhouette', async () => {
  const universe = await loadUniverse();
  const stepFienta = resolveMovement(universe, 'step_fienta');
  const stepIn = universe.pose_atoms.find((pose) => pose.id === 'MLF_CP2');
  const cp2 = stepFienta.pose_atoms[1];

  assert.ok(stepIn);
  assert.equal(cp2.id, 'STEP_FIENTA');
  assert.equal(cp2.label, stepIn.label);
  assert.deepEqual(cp2.joints, stepIn.joints);
  assert.deepEqual(cp2.body, stepIn.body);
  assert.equal(cp2.angles.rotation_degrees, stepIn.angles.rotation_degrees);
});

test('Step Fienta CP4 steps back with the CP2 silhouette', async () => {
  const universe = await loadUniverse();
  const stepFienta = resolveMovement(universe, 'step_fienta');
  const cp2 = stepFienta.pose_atoms[1];
  const cp4 = stepFienta.pose_atoms[3];

  assert.equal(cp4.id, 'STEP_FIENTA_BACK');
  assert.equal(cp4.label, 'left leg step back');
  assert.deepEqual(cp4.joints, cp2.joints);
  assert.deepEqual(cp4.body, cp2.body);
  assert.equal(cp4.angles.rotation_degrees, cp2.angles.rotation_degrees);
});

test('Bencao impact uses the Queixada impact figure', async () => {
  const universe = await loadUniverse();
  const bencao = resolveMovement(universe, 'bencao');
  const source = universe.pose_atoms.find((pose) => pose.id === 'Q_IMPACT');
  const impact = bencao.pose_atoms[2];

  assert.ok(source);
  assert.equal(impact.id, 'BENCAO_IMPACT');
  assert.equal(impact.label, '{kick} impact');
  assert.deepEqual(impact.joints, source.joints);
  assert.deepEqual(impact.body, source.body);
});

test('Bencao landing uses the Meia Lua step-in figure', async () => {
  const universe = await loadUniverse();
  const bencao = resolveMovement(universe, 'bencao');
  const source = universe.pose_atoms.find((pose) => pose.id === 'MLF_CP2');
  const landing = bencao.pose_atoms[3];

  assert.ok(source);
  assert.equal(landing.id, 'BENCAO_LANDING');
  assert.equal(landing.label, '{kick} landing');
  assert.deepEqual(landing.joints, source.joints);
  assert.deepEqual(landing.body, source.body);
});

test('Queixada CP4 uses the Meia Lua side extension figure as-is', async () => {
  const universe = await loadUniverse();
  const queixada = resolveMovement(universe, 'queixada');
  const source = universe.pose_atoms.find((pose) => pose.id === 'MLF_CP6');
  const cp4 = queixada.pose_atoms[3];

  assert.ok(source);
  assert.equal(cp4.id, 'Q_LOAD');
  assert.equal(cp4.label, 'Queixada loading');
  assert.deepEqual(cp4.joints, source.joints);
  assert.deepEqual(cp4.body, source.body);
  assert.deepEqual(cp4.angles, source.angles);
});

test('Queixada impact uses the Meia Lua leg lift figure', async () => {
  const universe = await loadUniverse();
  const queixada = resolveMovement(universe, 'queixada');
  const source = universe.pose_atoms.find((pose) => pose.id === 'MLF_CP3');
  const impact = queixada.pose_atoms[4];

  assert.ok(source);
  assert.equal(impact.id, 'Q_IMPACT');
  assert.equal(impact.label, 'Queixada impact');
  assert.deepEqual(impact.joints, source.joints);
});

test('Queixada arc uses the Meia Lua peak arc figure', async () => {
  const universe = await loadUniverse();
  const queixada = resolveMovement(universe, 'queixada');
  const source = universe.pose_atoms.find((pose) => pose.id === 'MLF_CP4');
  const peak = queixada.pose_atoms[5];

  assert.ok(source);
  assert.equal(peak.id, 'Q_CP4');
  assert.equal(peak.label, 'queixada arc');
  assert.deepEqual(peak.joints, source.joints);
  assert.deepEqual(peak.body, source.body);
  assert.deepEqual(peak.angles, source.angles);
});

test('universe parser rejects non-Au transition chains that diverge from pose interface order', async () => {
  const raw = JSON.parse(await readFile('content/movements/universe.json', 'utf8')) as any;
  const queixadaIndex = raw.movements.findIndex((movement: { id: string }) => movement.id === 'queixada');
  assert.notEqual(queixadaIndex, -1);
  const queixada = raw.movements[queixadaIndex];
  queixada.transitions[0] = { ...queixada.transitions[0], from: 'Q_CP4', to: 'Q_CP3' };

  assert.throws(
    () => parseCapoeiraUniverseJson(raw),
    new RegExp(`movements\\[${queixadaIndex}\\]\\.transitions\\[0\\] must connect GINGA_RLB to ESQUIVA_DE_LADO`),
  );
});

function poseWidth(pose: { joints: Record<string, { x: number }> }): number {
  const xs = Object.values(pose.joints).map((joint) => joint.x);
  return Math.max(...xs) - Math.min(...xs);
}

function poseHeight(pose: { joints: Record<string, { y: number }> }): number {
  const ys = Object.values(pose.joints).map((joint) => joint.y);
  return Math.max(...ys) - Math.min(...ys);
}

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

test('Au family variants encode one-hand and no-hand contact differences', async () => {
  const universe = await loadUniverse();
  const auDeUmaMao = resolveMovement(universe, 'au_de_uma_mao');
  const auSemMao = resolveMovement(universe, 'au_sem_mao');

  for (const poseId of ['AU_CP3', 'AU_DE_UMA_MAO_CP4', 'AU_DE_UMA_MAO_CP5']) {
    const pose = auDeUmaMao.pose_atoms.find((candidate) => candidate.id === poseId);
    assert.ok(pose, poseId);
    assert.deepEqual(pose.body.ground_contacts, ['right_hand'], poseId);
    assert.ok(pose.body.airborne_parts.includes('left_hand'), poseId);
  }

  for (const poseId of ['AU_SEM_MAO_CP3', 'AU_SEM_MAO_CP4', 'AU_SEM_MAO_CP5']) {
    const pose = auSemMao.pose_atoms.find((candidate) => candidate.id === poseId);
    assert.ok(pose, poseId);
    assert.deepEqual(pose.body.ground_contacts.filter((part) => part.endsWith('_hand')), [], poseId);
    assert.ok(pose.body.airborne_parts.includes('left_hand'), poseId);
    assert.ok(pose.body.airborne_parts.includes('right_hand'), poseId);
  }
});
