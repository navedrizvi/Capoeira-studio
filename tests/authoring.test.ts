import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { loadPoseAtoms } from '../src/authoring/build-universe-cli.js';
import { AuthoringValidationError, compileUniverse } from '../src/authoring/compileUniverse.js';
import { movementDefinitions } from '../src/authoring/movements/index.js';
import type { MovementRecipe } from '../src/authoring/types.js';
import { universeMetadata } from '../src/authoring/universeMetadata.js';
import { parseCapoeiraUniverseJson, resolveMovement } from '../src/domain/schema.js';
import { expectPresent } from './helpers.js';

test('authoring compiler regenerates the committed universe read model', async () => {
  const compiled = await compileAuthoredUniverse();
  const committed = JSON.parse(await readFile('content/movements/universe.json', 'utf8')) as unknown;

  assert.deepEqual(JSON.parse(JSON.stringify(compiled)), committed);
});

test('compiler derives movement interface, inverse, and transitions from recipe order', async () => {
  const compiled = await compileAuthoredUniverse();
  const universe = parseCapoeiraUniverseJson(compiled);
  const queixada = universe.movements.find((movement) => movement.id === 'queixada');
  const recipe = recipeById('queixada');
  const recipeOrder = recipe.sequence.map((checkpoint) => checkpoint.pose);

  assert.ok(queixada);
  assert.deepEqual(
    [queixada.pose_interface.entry, ...queixada.pose_interface.through, queixada.pose_interface.exit],
    recipeOrder,
  );
  assert.deepEqual(
    [queixada.inverse?.pose_interface.entry, ...(queixada.inverse?.pose_interface.through ?? []), queixada.inverse?.pose_interface.exit],
    [...recipeOrder].reverse(),
  );
  assert.deepEqual(
    queixada.transitions?.map((transition) => [transition.from, transition.to]),
    recipeOrder.slice(0, -1).map((from, index) => [from, expectPresent(recipeOrder[index + 1])]),
  );
});

test('Queixada correction is a one-recipe checkpoint deletion', async () => {
  const recipe = recipeById('queixada');
  assert.equal(recipe.sequence.some((checkpoint) => checkpoint.pose === 'STEP_FIENTA'), false);

  const universe = parseCapoeiraUniverseJson(await compileAuthoredUniverse());
  const queixada = resolveMovement(universe, 'queixada');
  const queixadaLeft = resolveMovement(universe, 'queixada_left');
  const generatedIds = [
    ...queixada.pose_atoms.map((pose) => pose.id),
    ...(queixada.inverse?.pose_interface.through ?? []),
    ...(queixada.transitions?.flatMap((transition) => [transition.from, transition.to]) ?? []),
    ...queixadaLeft.pose_atoms.map((pose) => pose.id),
  ];

  assert.equal(generatedIds.some((id) => id === 'STEP_FIENTA' || id === 'STEP_FIENTA_MIRROR'), false);
});

test('Meia Lua de Frente rendered CP5 requiredness is movement-local', async () => {
  const recipe = recipeById('meia_lua_de_frente');
  const cp5 = expectPresent(recipe.sequence[4], 'missing Meia Lua CP5');
  assert.deepEqual({ pose: cp5.pose, action: cp5.action, required: cp5.required ?? true }, {
    pose: 'EXTENDED_LEFT_LEG_FOLLOW_THROUGH',
    action: 'follow_through',
    required: true,
  });

  const universe = parseCapoeiraUniverseJson(await compileAuthoredUniverse());
  const movement = universe.movements.find((candidate) => candidate.id === 'meia_lua_de_frente');
  const annotation = movement?.checkpoint_annotations?.find((candidate) => candidate.ordinal === 5);

  assert.ok(annotation);
  assert.equal(annotation.pose, 'EXTENDED_LEFT_LEG_FOLLOW_THROUGH');
  assert.equal(annotation.required, true);
  assert.deepEqual(annotation.markers, []);
  assert.equal(universe.pose_atoms.some((pose) => pose.markers.some((marker) => marker.kind === 'optional')), false);
});

test('Ginga uses Paralela as the middle beat (upright parallel step, not Cocorinha)', async () => {
  const recipe = recipeById('ginga');
  assert.deepEqual(recipe.sequence.map((checkpoint) => checkpoint.pose), [
    'GINGA_RLB',
    'PARALELA',
    'GINGA_LLB',
    'PARALELA',
    'GINGA_RLB',
  ]);

  const universe = parseCapoeiraUniverseJson(await compileAuthoredUniverse());
  const ginga = resolveMovement(universe, 'ginga');
  assert.equal(ginga.pose_atoms.filter((pose) => pose.id === 'PARALELA').length, 2);
  assert.equal(ginga.pose_atoms.some((pose) => pose.id === 'COCORINHA'), false);

  assert.deepEqual(ginga.transitions?.[0]?.motion, { kind: 'lateral', direction: 'right' });
});

test('Bencao keeps the five-CP rendered recipe without MLF leg lift chamber', async () => {
  const recipe = recipeById('bencao');
  assert.deepEqual(recipe.sequence.map((checkpoint) => checkpoint.pose), [
    'GINGA_RLB',
    'STANDING_PARALLEL_PRE_KICK',
    'LINEAR_PUSH_KICK_IMPACT',
    'LINEAR_PUSH_KICK_LANDING',
    'GINGA_RLB',
  ]);

  const universe = parseCapoeiraUniverseJson(await compileAuthoredUniverse());
  const bencao = resolveMovement(universe, 'bencao');
  assert.equal(bencao.pose_atoms.length, 5);
  assert.equal(bencao.pose_atoms.some((pose) => pose.id === 'CHAMBER_LEFT_KNEE_FORWARD'), false);
});

test('authoring policy rejects Queixada reintroducing Step Fienta without an owner exception', async () => {
  const poseAtoms = await loadPoseAtoms(path.resolve('content/movements/poses'));
  const badDefinitions = movementDefinitions.map((definition) => {
    if (definition.type !== 'movement' || definition.id !== 'queixada') return definition;
    return {
      ...definition,
      sequence: [
        expectPresent(definition.sequence[0], 'missing Queixada entry checkpoint'),
        { pose: 'STEP_FIENTA', action: 'finta' as const },
        ...definition.sequence.slice(1),
      ],
    };
  });

  assert.throws(
    () => compileUniverse({ poseAtoms, movements: badDefinitions, metadata: universeMetadata }),
    AuthoringValidationError,
  );
});

test('Step Fienta variants put Esquiva de Lado and Fienta Rasteria markers on CP3 only', async () => {
  const universe = parseCapoeiraUniverseJson(await compileAuthoredUniverse());
  const base = resolveMovement(universe, 'step_fienta');
  const forward = resolveMovement(universe, 'step_fienta_step_forward');

  assert.deepEqual(base.pose_atoms.map((pose) => pose.id), [
    'GINGA_RLB',
    'STEP_FIENTA',
    'ESQUIVA_DE_LADO',
    'STEP_FIENTA_BACK',
    'GINGA_RLB',
  ]);
  assert.deepEqual(forward.pose_atoms.map((pose) => pose.id), [
    'GINGA_RLB',
    'STEP_FIENTA',
    'ESQUIVA_DE_LADO',
    'STEP_FIENTA',
    'GINGA_RLB',
  ]);

  const baseCp2 = expectPresent(base.pose_atoms[1], 'missing Step Fienta CP2');
  const baseCp3 = expectPresent(base.pose_atoms[2], 'missing Step Fienta CP3');
  const baseCp4 = expectPresent(base.pose_atoms[3], 'missing Step Fienta CP4');
  const forwardCp2 = expectPresent(forward.pose_atoms[1], 'missing Step Fienta forward CP2');
  const forwardCp3 = expectPresent(forward.pose_atoms[2], 'missing Step Fienta forward CP3');
  const forwardCp4 = expectPresent(forward.pose_atoms[3], 'missing Step Fienta forward CP4');

  assert.equal(baseCp3.label, 'Left leg step forward');
  assert.equal(forwardCp3.label, 'Left leg step forward');
  assert.deepEqual(baseCp3.markers.map((marker) => marker.label), ['esquiva de lado', 'fienta rasteria']);
  assert.deepEqual(forwardCp3.markers.map((marker) => marker.label), ['esquiva de lado', 'fienta rasteria']);
  assert.equal(baseCp2.markers.some((marker) => marker.label === 'fienta rasteria'), false);
  assert.equal(baseCp4.markers.some((marker) => marker.label === 'fienta rasteria'), false);
  assert.equal(forwardCp2.markers.some((marker) => marker.label === 'fienta rasteria'), false);
  assert.equal(forwardCp4.markers.some((marker) => marker.label === 'fienta rasteria'), false);
  assert.equal(forwardCp4.label, 'right leg step forward');
});

async function compileAuthoredUniverse() {
  const poseAtoms = await loadPoseAtoms(path.resolve('content/movements/poses'));
  return compileUniverse({
    poseAtoms,
    movements: movementDefinitions,
    metadata: universeMetadata,
  });
}

function recipeById(id: string): MovementRecipe {
  const recipe = movementDefinitions.find((definition): definition is MovementRecipe => definition.type === 'movement' && definition.id === id);
  assert.ok(recipe, `missing recipe ${id}`);
  return recipe;
}
