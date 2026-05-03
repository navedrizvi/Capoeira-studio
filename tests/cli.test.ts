import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdtemp, readFile, readdir, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import test from 'node:test';
import { loadUniverse } from './helpers.js';

const execFileAsync = promisify(execFile);

test('CLI renders strip artifacts with movement-specific manifests for every current movement', async () => {
  const universe = await loadUniverse();

  for (const movement of universe.movements) {
    const outDir = await mkdtemp(path.join(tmpdir(), `capoeira-${movement.id}-`));
    await execFileAsync(process.execPath, ['dist/src/cli.js', movement.id, '--mode', 'strip', '--out', outDir], {
      cwd: process.cwd(),
    });

    await assertFile(path.join(outDir, `${movement.id}-front-strip.svg`));
    await assertFile(path.join(outDir, 'manifest.json'));
    await assertFile(path.join(outDir, 'index.html'));

    const manifest = JSON.parse(await readFile(path.join(outDir, 'manifest.json'), 'utf8')) as {
      movement_id: string;
      movement_name: string;
      output_mode: string;
      pose_atoms: Array<{ files: Record<string, string> }>;
      strips: { front: string };
    };
    const expectedPoseCount = [movement.pose_interface.entry, ...movement.pose_interface.through, movement.pose_interface.exit].length;

    assert.equal(manifest.movement_id, movement.id);
    assert.equal(manifest.movement_name, movement.name);
    assert.equal(manifest.output_mode, 'strip');
    assert.equal(manifest.pose_atoms.length, expectedPoseCount);
    assert.equal(manifest.strips.front, `${movement.id}-front-strip.svg`);
    assert.deepEqual(manifest.pose_atoms[0].files, {});
  }
});

test('CLI panel mode writes one distinct file per resolved Au CP', async () => {
  const outDir = await mkdtemp(path.join(tmpdir(), 'capoeira-au-panels-'));
  await execFileAsync(process.execPath, ['dist/src/cli.js', 'au', '--mode', 'panels', '--out', outDir], {
    cwd: process.cwd(),
  });

  const expectedFiles = [
    'front/au-cp1-ginga-rlb.svg',
    'front/au-cp2-au-cp2.svg',
    'front/au-cp3-au-cp3.svg',
    'front/au-cp4-au-cp4.svg',
    'front/au-cp5-au-cp5.svg',
    'front/au-cp6-au-cp6.svg',
    'front/au-cp7-ginga-rlb.svg',
  ];

  for (const file of expectedFiles) {
    await assertFile(path.join(outDir, file));
  }

  const panelFiles = await readdir(path.join(outDir, 'front'));
  assert.deepEqual(panelFiles.sort(), expectedFiles.map((file) => path.basename(file)).sort());

  const manifest = JSON.parse(await readFile(path.join(outDir, 'manifest.json'), 'utf8')) as {
    output_mode: string;
    pose_atoms: Array<{ id: string; slug: string; files: { front: string } }>;
    strips: Record<string, string>;
  };
  assert.equal(manifest.output_mode, 'panels');
  assert.deepEqual(manifest.strips, {});
  assert.deepEqual(manifest.pose_atoms.map((pose) => pose.files.front), expectedFiles);
  assert.deepEqual(manifest.pose_atoms.map((pose) => pose.slug), [
    'au-cp1-ginga-rlb',
    'au-cp2-au-cp2',
    'au-cp3-au-cp3',
    'au-cp4-au-cp4',
    'au-cp5-au-cp5',
    'au-cp6-au-cp6',
    'au-cp7-ginga-rlb',
  ]);
});

async function assertFile(filePath: string): Promise<void> {
  const fileStat = await stat(filePath);
  assert.ok(fileStat.isFile(), filePath);
}
