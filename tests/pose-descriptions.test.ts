/**
 * ACI.4 — Corporeal description coverage contract.
 *
 * Every authored pose atom must declare an explicit `description` field:
 * either a well-formed {@link PoseDescription} block or the literal `null`
 * marker. A missing field is an authoring error — the binary choice must
 * be explicit so the authoring surface stays LLM-legible.
 *
 * This test is the outermost gate: even if the grammar validator regresses,
 * the repository contract stays intact here.
 */
import assert from 'node:assert/strict';
import path from 'node:path';
import test from 'node:test';
import { loadPoseAtoms } from '../src/authoring/build-universe-cli.js';
import type { AuthoredPoseAtom, PoseDescription } from '../src/authoring/types.js';

const VALID_WEIGHTS: ReadonlySet<PoseDescription['weight']> = new Set([
  'left_foot',
  'right_foot',
  'both_feet',
  'hands',
  'transient',
]);

const VALID_FACINGS: ReadonlySet<PoseDescription['facing']> = new Set([
  'forward',
  'left',
  'right',
  'inverted',
]);

const SCHEMATIC_NULL_ATOMS = new Set(['PARALELA', 'STEP_FIENTA', 'STEP_FIENTA_BACK']);

async function loadAuthored(): Promise<AuthoredPoseAtom[]> {
  return loadPoseAtoms(path.resolve('content/movements/poses'));
}

test('ACI.4: every authored pose atom has an explicit description field (block or null)', async () => {
  const atoms = await loadAuthored();
  const missing: string[] = [];
  for (const atom of atoms) {
    if (!('description' in atom)) missing.push(atom.id);
  }
  assert.equal(
    missing.length,
    0,
    `Authored pose atoms missing 'description' field (must be a PoseDescription block or null): ${missing.join(', ')}`,
  );
});

test('ACI.4: every description block is well-formed (non-empty body_shape, valid weight and facing, landmark types)', async () => {
  const atoms = await loadAuthored();
  for (const atom of atoms) {
    const desc = atom.description;
    if (desc === null) continue;
    assert.ok(
      desc && typeof desc === 'object',
      `${atom.id}.description must be a PoseDescription object or null`,
    );
    assert.equal(
      typeof desc.body_shape,
      'string',
      `${atom.id}.description.body_shape must be a string`,
    );
    assert.ok(
      desc.body_shape.trim().length > 0,
      `${atom.id}.description.body_shape must be non-empty`,
    );
    assert.ok(
      VALID_WEIGHTS.has(desc.weight),
      `${atom.id}.description.weight must be one of ${[...VALID_WEIGHTS].join('|')}, got '${desc.weight}'`,
    );
    assert.ok(
      VALID_FACINGS.has(desc.facing),
      `${atom.id}.description.facing must be one of ${[...VALID_FACINGS].join('|')}, got '${desc.facing}'`,
    );
    if (desc.landmarks !== undefined) {
      assert.ok(Array.isArray(desc.landmarks), `${atom.id}.description.landmarks must be an array`);
      for (const [i, l] of desc.landmarks.entries()) {
        assert.equal(typeof l, 'string', `${atom.id}.description.landmarks[${i}] must be a string`);
        assert.ok((l as string).length > 0, `${atom.id}.description.landmarks[${i}] must be non-empty`);
      }
    }
  }
});

test('ACI.4: schematic-only atoms carry description: null (deliberate abstraction)', async () => {
  const atoms = await loadAuthored();
  const byId = new Map(atoms.map((a) => [a.id as string, a]));
  for (const id of SCHEMATIC_NULL_ATOMS) {
    const atom = byId.get(id);
    assert.ok(atom, `Expected schematic atom ${id} to exist`);
    assert.equal(
      atom.description,
      null,
      `Schematic atom ${id} must carry 'description: null' to signal deliberate abstraction`,
    );
  }
});

test('ACI.4: non-schematic atoms have a PoseDescription block (not null)', async () => {
  const atoms = await loadAuthored();
  const nullish: string[] = [];
  for (const atom of atoms) {
    if (SCHEMATIC_NULL_ATOMS.has(atom.id as string)) continue;
    if (atom.description === null) nullish.push(atom.id as string);
  }
  assert.equal(
    nullish.length,
    0,
    `Non-schematic authored atoms have description: null (either author a block or add to SCHEMATIC_NULL_ATOMS): ${nullish.join(', ')}`,
  );
});
