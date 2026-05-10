import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { movementDefinitions } from '../src/authoring/movements/index.js';
import type { MirrorMovementRecipe, MovementRecipe, VariantMovementRecipe } from '../src/authoring/types.js';
import { mirrorPose } from '../src/domain/mirror.js';
import { parseCapoeiraUniverseJson, resolveMovement } from '../src/domain/schema.js';
import { JOINT_NAMES } from '../src/domain/types.js';
import { expectPresent, loadAu, loadUniverse } from './helpers.js';

const movementRecipes = movementDefinitions.filter((definition): definition is MovementRecipe => definition.type === 'movement');
const variantRecipes = movementDefinitions.filter((definition): definition is VariantMovementRecipe => definition.type === 'variant');
const mirrorRecipes = movementDefinitions.filter((definition): definition is MirrorMovementRecipe => definition.type === 'mirror');

const EXPECTED_MOVEMENT_POSE_ORDERS = new Map<string, string[]>([
  ...movementRecipes.map((recipe): [string, string[]] => [
    recipe.id,
    recipe.sequence.map((checkpoint) => checkpoint.pose),
  ]),
  ...mirrorRecipes.flatMap((recipe): [string, string[]][] => {
    const source = movementRecipes.find((candidate) => candidate.id === recipe.mirror_of);
    if (!source) return []; // mirror of a variant — validated via universe resolution
    return [[recipe.id, source.sequence.map((checkpoint) => `${checkpoint.pose}_MIRROR`)]];
  }),
]);

const EXPECTED_MOVEMENT_IDS = [
  ...movementRecipes.map((recipe) => recipe.id),
  ...variantRecipes.map((recipe) => recipe.id),
  ...mirrorRecipes.map((recipe) => recipe.id),
  // auto-generated _left mirrors for every base+variant movement without an explicit mirror
  ...[...movementRecipes, ...variantRecipes]
    .filter((r) => !mirrorRecipes.some((m) => m.mirror_of === r.id))
    .map((r) => `${r.id}_left`),
];

test('au JSON validates and keeps canonical pose order', async () => {
  const movement = await loadAu();
  assert.equal(movement.id, 'au');
  const expected = EXPECTED_MOVEMENT_POSE_ORDERS.get('au');
  assert.ok(expected);
  assert.deepEqual(movement.pose_atoms.map((pose) => pose.id), expected);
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
  assert.deepEqual(universe.movements.map((movement) => movement.id), EXPECTED_MOVEMENT_IDS);

  for (const [movementId, expectedPoseOrder] of EXPECTED_MOVEMENT_POSE_ORDERS) {
    const movement = resolveMovement(universe, movementId);
    assert.deepEqual(movement.pose_atoms.map((pose) => pose.id), expectedPoseOrder, movementId);
    if (movement.transitions) {
      assert.equal(movement.transitions.length, expectedPoseOrder.length - 1, movementId);
      movement.transitions.forEach((transition, index) => {
        assert.equal(transition.from, expectedPoseOrder[index], `${movementId} transition ${index + 1} from`);
        assert.equal(transition.to, expectedPoseOrder[index + 1], `${movementId} transition ${index + 1} to`);
      });
    }
  }
});

test('pose markers identify reusable optional and variation beats', async () => {
  const universe = await loadUniverse();
  const meiaLua = resolveMovement(universe, 'meia_lua_de_frente');
  const renderedCp5 = expectPresent(meiaLua.pose_atoms[4], 'missing rendered CP5');
  const landing = meiaLua.pose_atoms.find((pose) => pose.id === 'MLF_CP5');

  assert.equal(renderedCp5.id, 'EXTENDED_LEFT_LEG_FOLLOW_THROUGH');
  assert.deepEqual(renderedCp5.markers, []);
  assert.ok(landing);
  assert.deepEqual(landing.markers, []);
});

test('Step Fienta CP2 uses the right-leg step-in silhouette', async () => {
  const universe = await loadUniverse();
  const cp2 = universe.pose_atoms.find((p) => p.id === 'STEP_FIENTA');
  assert.ok(cp2);
  assert.equal(cp2.derived_from, 'STANDING_PARALLEL_PRE_KICK');
});

test('Step Fienta CP4 steps back with the CP2 silhouette', async () => {
  const universe = await loadUniverse();
  const cp4 = universe.pose_atoms.find((p) => p.id === 'STEP_FIENTA_BACK');
  assert.ok(cp4);
  assert.equal(cp4.derived_from, 'STANDING_PARALLEL_PRE_KICK');
});

test('Bencao impact uses the Queixada impact figure', async () => {
  const universe = await loadUniverse();
  const impact = universe.pose_atoms.find((p) => p.id === 'LINEAR_PUSH_KICK_IMPACT');
  assert.ok(impact);
  assert.equal(impact.derived_from, 'CHAMBER_LEFT_KNEE_FORWARD');
});

test('Bencao landing uses the Meia Lua step-in figure', async () => {
  const universe = await loadUniverse();
  const landing = universe.pose_atoms.find((p) => p.id === 'LINEAR_PUSH_KICK_LANDING');
  assert.ok(landing);
  assert.equal(landing.derived_from, 'STANDING_PARALLEL_PRE_KICK');
});

test('Queixada loading uses the Meia Lua side extension figure as-is', async () => {
  const universe = await loadUniverse();
  const qLoad = universe.pose_atoms.find((p) => p.id === 'KICK_LOAD_OPPOSITE_HIP');
  assert.ok(qLoad);
  assert.equal(qLoad.derived_from, 'EXTENDED_LEFT_LEG_FOLLOW_THROUGH');
});

test('Queixada impact uses the Meia Lua leg lift figure', async () => {
  const universe = await loadUniverse();
  const impact = universe.pose_atoms.find((p) => p.id === 'KICK_IMPACT_HORIZONTAL_ARC');
  assert.ok(impact);
  assert.equal(impact.derived_from, 'CHAMBER_LEFT_KNEE_FORWARD');
});

test('Queixada arc uses the Meia Lua peak arc figure', async () => {
  const universe = await loadUniverse();
  const qArc = universe.pose_atoms.find((p) => p.id === 'KICK_PEAK_HORIZONTAL_ARC');
  assert.ok(qArc);
  assert.equal(qArc.derived_from, 'MLF_CP4');
});

test('universe parser rejects non-Au transition chains that diverge from pose interface order', async () => {
  const raw = JSON.parse(await readFile('content/movements/universe.json', 'utf8')) as any;
  const queixadaIndex = raw.movements.findIndex((movement: { id: string }) => movement.id === 'queixada');
  assert.notEqual(queixadaIndex, -1);
  const queixada = raw.movements[queixadaIndex];
  queixada.transitions[0] = { ...queixada.transitions[0], from: 'KICK_PEAK_HORIZONTAL_ARC', to: 'CROSS_STEP_RIGHT_TO_LEFT' };

  assert.throws(
    () => parseCapoeiraUniverseJson(raw),
    new RegExp(`movements\\[${queixadaIndex}\\]\\.transitions\\[0\\] must connect an adjacent pose_interface pair`),
  );
});

test('runtime mirror flips Queixada stances without mirrored authored pose atoms', async () => {
  const universe = await loadUniverse();
  const mirrored = resolveMovement(universe, 'queixada_left');
  const sourceArc = universe.pose_atoms.find((pose) => pose.id === 'KICK_PEAK_HORIZONTAL_ARC');
  const mirroredArc = mirrored.pose_atoms.find((pose) => pose.id === 'KICK_PEAK_HORIZONTAL_ARC_MIRROR');

  assert.ok(sourceArc);
  assert.ok(mirroredArc);
  const mirroredEntry = expectPresent(mirrored.pose_atoms[0], 'missing mirrored entry');
  assert.equal(universe.pose_atoms.some((pose) => pose.id.endsWith('_MIRROR')), false);
  assert.equal(mirroredEntry.stance.id, 'llb');
  assert.equal(mirroredEntry.stance.ginga_side, 'left_back');
  const mirroredExit = expectPresent(mirrored.pose_atoms.at(-1), 'missing mirrored exit');
  assert.equal(mirroredExit.stance.id, 'rlb');
  assert.equal(mirroredExit.stance.ginga_side, 'right_back');
  assert.deepEqual(mirroredArc.joints, mirrorPose(sourceArc).joints);
});

test('universe parser rejects inverse on a mirrored movement', async () => {
  const raw = JSON.parse(await readFile('content/movements/universe.json', 'utf8')) as any;
  const queixadaLeftIndex = raw.movements.findIndex((m: { id: string }) => m.id === 'queixada_left');
  assert.notEqual(queixadaLeftIndex, -1);
  raw.movements[queixadaLeftIndex].inverse = {
    id: 'queixada_left_inverse',
    pose_interface: { entry: 'GINGA_RLB', through: [], exit: 'GINGA_RLB' },
  };

  assert.throws(
    () => parseCapoeiraUniverseJson(raw),
    /movements\[\d+\]\.inverse is not allowed on a mirrored movement/,
  );
});

test('universe parser rejects authored sequencias with stance mismatches', async () => {
  const raw = JSON.parse(await readFile('content/movements/universe.json', 'utf8')) as any;
  raw.sequences = [{ id: 'bad_sequencia', movement_refs: ['queixada', 'au'] }];

  assert.throws(
    () => parseCapoeiraUniverseJson(raw),
    /sequences\[0\]: stance mismatch between queixada \(exits llb:left_back\) and au \(entries rlb:right_back\)/,
  );
});

test('universe parser rejects empty authored sequencias', async () => {
  const raw = JSON.parse(await readFile('content/movements/universe.json', 'utf8')) as any;
  raw.sequences = [{ id: 'empty', movement_refs: [] }];

  assert.throws(
    () => parseCapoeiraUniverseJson(raw),
    /sequences\[0\]\.movement_refs must have at least one entry/,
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
  // Remove mirrors that reference the movement we're replacing to avoid broken mirror_of refs
  raw.movements = raw.movements.filter((m: any) => m.mirror_of !== 'au');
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
  assert.equal(expectPresent(universe.movements[0], 'missing cyclic test movement').kind, 'cyclic_oscillation');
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
