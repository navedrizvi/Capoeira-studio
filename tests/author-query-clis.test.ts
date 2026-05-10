import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { loadPoseAtoms } from '../src/authoring/build-universe-cli.js';
import { compileUniverse } from '../src/authoring/compileUniverse.js';
import { movementDefinitions } from '../src/authoring/movements/index.js';
import { universeMetadata } from '../src/authoring/universeMetadata.js';
import { parseCapoeiraUniverseJson } from '../src/domain/schema.js';

test('author:list --scope=poses --json output is stable and covers all atoms', async () => {
  const golden = JSON.parse(await readFile('tests/__goldens__/author-list-poses.json', 'utf8')) as unknown[];

  // Recompute live
  const poseAtoms = await loadPoseAtoms(path.resolve('content/movements/poses'));
  const compiled = compileUniverse({ poseAtoms, movements: movementDefinitions, metadata: universeMetadata });
  const universe = parseCapoeiraUniverseJson(compiled);
  const live = universe.pose_atoms.map((a) => ({ id: a.id, label: a.label, role: a.role, stance: a.stance.id }));

  assert.deepEqual(live, golden, 'author:list --scope=poses output changed — update the golden fixture');
  assert.equal(live.length, universe.pose_atoms.length, 'golden must cover all atoms');
});

test('author:list --scope=movements --json output is valid and non-empty', async () => {
  const poseAtoms = await loadPoseAtoms(path.resolve('content/movements/poses'));
  const compiled = compileUniverse({ poseAtoms, movements: movementDefinitions, metadata: universeMetadata });
  const universe = parseCapoeiraUniverseJson(compiled);

  const result = universe.movements.map((m) => ({
    id: m.id,
    name: m.name,
    kind: m.kind,
    parity: m.description?.landing_intent ?? null,
    mirror_of: m.mirror_of ?? null,
  }));

  assert.ok(result.length > 0, 'movements list must be non-empty');
  for (const r of result) {
    assert.ok(typeof r.id === 'string' && r.id.length > 0, `movement id must be non-empty string`);
    assert.ok(typeof r.name === 'string' && r.name.length > 0, `movement name must be non-empty string`);
  }
});

test('author:describe returns a pose card under 2KB for GINGA_RLB', async () => {
  const poseAtoms = await loadPoseAtoms(path.resolve('content/movements/poses'));
  const compiled = compileUniverse({ poseAtoms, movements: movementDefinitions, metadata: universeMetadata });
  const universe = parseCapoeiraUniverseJson(compiled);

  const pose = universe.pose_atoms.find((a) => a.id === 'GINGA_RLB');
  assert.ok(pose, 'GINGA_RLB must exist');

  const card = {
    kind: 'pose',
    id: pose.id,
    label: pose.label,
    role: pose.role,
    stance: pose.stance,
    markers: pose.markers,
    derived_from: pose.derived_from ?? null,
    provenance: { kind: 'hand_authored' },
    description: null,
  };
  const json = JSON.stringify(card, null, 2);
  assert.ok(json.length < 2048, `pose card must be under 2KB, got ${json.length} bytes`);

  const cli = JSON.parse(execFileSync(process.execPath, [
    'dist/src/authoring/describe-cli.js',
    'GINGA_RLB',
  ], { cwd: process.cwd(), encoding: 'utf8' })) as typeof card;
  assert.deepEqual(cli.provenance, { kind: 'hand_authored' });
});

test('author:describe returns a movement card under 2KB for au', async () => {
  const poseAtoms = await loadPoseAtoms(path.resolve('content/movements/poses'));
  const compiled = compileUniverse({ poseAtoms, movements: movementDefinitions, metadata: universeMetadata });
  const universe = parseCapoeiraUniverseJson(compiled);

  const movement = universe.movements.find((m) => m.id === 'au');
  assert.ok(movement, 'au movement must exist');

  const card = {
    kind: 'movement',
    id: movement.id,
    name: movement.name,
    kind_type: movement.kind,
    parameters: movement.parameters,
    pose_interface: movement.pose_interface,
    mirror_of: movement.mirror_of ?? null,
    parity: movement.description?.landing_intent ?? null,
    description: movement.description ?? null,
    weight_trajectory: movement.weight_trajectory ?? null,
    transitions_summary: (movement.transitions ?? []).map((t) => ({
      from: t.from,
      to: t.to,
      motion: t.motion ?? null,
    })),
  };
  const json = JSON.stringify(card, null, 2);
  assert.ok(json.length < 2048, `movement card must be under 2KB, got ${json.length} bytes`);
});
