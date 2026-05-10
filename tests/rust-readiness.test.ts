import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { Either } from 'effect';
import { brand } from '../src/fp/brand.js';
import * as NonEmpty from '../src/fp/nonEmpty.js';
import { mirrorPose } from '../src/domain/mirror.js';
import { parseCapoeiraUniverseJsonResult } from '../src/domain/schema.js';
import type { MovementId } from '../src/domain/types.js';
import { computeProjectionBox, projectPose } from '../src/render/project.js';
import * as Kernel from '../src/kernel/geometry.js';
import { buildRustGeometryGolden } from '../src/kernel/rustGolden.js';
import { expectPresent, loadUniverse } from './helpers.js';

test('Rust-readiness branded primitives are runtime-zero-cost', () => {
  const id: MovementId = brand<string, 'MovementId'>('au');
  assert.equal(id, 'au');
});

test('Rust-readiness non-empty helper exposes checked head and last', () => {
  const values = NonEmpty.getOrThrowWith([1, 2, 3], () => new Error('empty'));
  assert.equal(NonEmpty.head(values), 1);
  assert.equal(NonEmpty.last(values), 3);
  assert.throws(() => NonEmpty.getOrThrowWith([], () => new Error('empty')), /empty/);
});

test('domain parser exposes Either result without removing throwing parser API', async () => {
  const raw = JSON.parse(await readFile('content/movements/universe.json', 'utf8')) as unknown;
  const parsed = parseCapoeiraUniverseJsonResult(raw);
  assert.equal(Either.isRight(parsed), true);

  const failed = parseCapoeiraUniverseJsonResult({ id: 'wrong' });
  assert.equal(Either.isLeft(failed), true);
  if (Either.isLeft(failed)) {
    assert.equal(failed.left.kind, 'validation');
    assert.match(failed.left.message, /universe.id must be capoeira-beta-universe/);
  }
});

test('kernel geometry facade preserves current TypeScript outputs', async () => {
  const universe = await loadUniverse();
  const pose = expectPresent(universe.pose_atoms.find((candidate) => candidate.id === 'AU_CP3'));
  const box = computeProjectionBox(universe.pose_atoms);

  assert.deepEqual(Kernel.computeProjectionBox(universe.pose_atoms), box);
  assert.deepEqual(Kernel.projectPose(pose, box), projectPose(pose, box));
  assert.deepEqual(Kernel.mirrorPose(pose), mirrorPose(pose));
  assert.equal(Kernel.roundToSvgPrecision(1 / 3), 0.333);
});

test('Rust geometry golden fixture stays in sync with TypeScript kernel output', async () => {
  const universe = await loadUniverse();
  const expected = JSON.parse(await readFile('tests/__goldens__/rust-geometry.json', 'utf8')) as unknown;
  assert.deepEqual(buildRustGeometryGolden(universe), expected);
});
