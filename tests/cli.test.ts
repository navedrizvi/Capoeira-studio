import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdtemp, readFile, readdir, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import test from 'node:test';
import { resolveMovement } from '../src/domain/schema.js';
import { expectPresent, loadUniverse } from './helpers.js';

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
    const expectedPoseCount = resolveMovement(universe, movement.id).pose_atoms.length;

    assert.equal(manifest.movement_id, movement.id);
    assert.equal(manifest.movement_name, movement.name);
    assert.equal(manifest.output_mode, 'strip');
    assert.equal(manifest.pose_atoms.length, expectedPoseCount);
    assert.equal(manifest.strips.front, `${movement.id}-front-strip.svg`);
    assert.deepEqual(expectPresent(manifest.pose_atoms[0]).files, {});
  }
});

test('CLI renders sequencia strips with connector dedup and movement segments', async () => {
  const outDir = await mkdtemp(path.join(tmpdir(), 'capoeira-sequencia-au-au-'));
  await execFileAsync(process.execPath, ['dist/src/cli.js', '--sequencia', 'au', 'au', '--mode', 'strip', '--out', outDir], {
    cwd: process.cwd(),
  });

  await assertFile(path.join(outDir, 'front-strip.svg'));
  await assertFile(path.join(outDir, 'manifest.json'));
  await assertFile(path.join(outDir, 'index.html'));

  const manifest = JSON.parse(await readFile(path.join(outDir, 'manifest.json'), 'utf8')) as {
    id: string;
    movement_refs: string[];
    output_mode: string;
    pose_atoms: Array<{ id: string; files: Record<string, string> }>;
    strips: { front: string };
    movement_segments: Array<{ movement_id: string; start_index: number; end_index: number }>;
    stance_trace: Array<{ movement_id: string }>;
    entry_stance: string;
    exit_stance: string;
  };

  assert.equal(manifest.id, 'au-au');
  assert.deepEqual(manifest.movement_refs, ['au', 'au']);
  assert.equal(manifest.output_mode, 'strip');
  assert.equal(manifest.pose_atoms.length, 13);
  assert.equal(manifest.strips.front, 'front-strip.svg');
  assert.deepEqual(manifest.movement_segments, [
    { movement_id: 'au', start_index: 0, end_index: 6 },
    { movement_id: 'au', start_index: 6, end_index: 12 },
  ]);
  assert.deepEqual(manifest.stance_trace.map((segment) => segment.movement_id), ['au', 'au']);
  assert.equal(manifest.entry_stance, 'rlb');
  assert.equal(manifest.exit_stance, 'rlb');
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

test('CLI can render southpaw strips with CPs ordered for right-to-left reading', async () => {
  const outDir = await mkdtemp(path.join(tmpdir(), 'capoeira-au-left-reverse-'));
  await execFileAsync(process.execPath, [
    'dist/src/cli.js',
    'au',
    '--southpaw',
    '--cp-order',
    'reverse',
    '--mode',
    'strip',
    '--out',
    outDir,
  ], {
    cwd: process.cwd(),
  });

  const manifest = JSON.parse(await readFile(path.join(outDir, 'manifest.json'), 'utf8')) as {
    id: string;
    cp_order: string;
    pose_atoms: Array<{ ordinal: number; slug: string }>;
    strips: { front: string };
  };
  assert.equal(manifest.id, 'au_left');
  assert.equal(manifest.cp_order, 'reverse');
  assert.equal(manifest.strips.front, 'au_left-front-strip.svg');
  assert.deepEqual(manifest.pose_atoms.map((pose) => pose.ordinal), [7, 6, 5, 4, 3, 2, 1]);
  assert.deepEqual(manifest.pose_atoms.map((pose) => pose.slug), [
    'au_left-cp7-ginga-rlb-mirror',
    'au_left-cp6-au-cp6-mirror',
    'au_left-cp5-au-cp5-mirror',
    'au_left-cp4-au-cp4-mirror',
    'au_left-cp3-au-cp3-mirror',
    'au_left-cp2-au-cp2-mirror',
    'au_left-cp1-ginga-rlb-mirror',
  ]);

  const svg = await readFile(path.join(outDir, 'au_left-front-strip.svg'), 'utf8');
  const cp7 = svg.indexOf('CP 7');
  const cp6 = svg.indexOf('CP 6');
  const cp1 = svg.indexOf('CP 1');
  assert.ok(cp7 !== -1 && cp6 !== -1 && cp1 !== -1);
  assert.ok(cp7 < cp6);
  assert.ok(cp6 < cp1);
});

test('CLI can render orthodox strips with CPs ordered for right-to-left reading', async () => {
  const outDir = await mkdtemp(path.join(tmpdir(), 'capoeira-au-reverse-'));
  await execFileAsync(process.execPath, [
    'dist/src/cli.js',
    'au',
    '--cp-order',
    'reverse',
    '--mode',
    'strip',
    '--out',
    outDir,
  ], {
    cwd: process.cwd(),
  });

  const manifest = JSON.parse(await readFile(path.join(outDir, 'manifest.json'), 'utf8')) as {
    id: string;
    cp_order: string;
    pose_atoms: Array<{ ordinal: number; slug: string }>;
    strips: { front: string };
  };
  assert.equal(manifest.id, 'au');
  assert.equal(manifest.cp_order, 'reverse');
  assert.equal(manifest.strips.front, 'au-front-strip.svg');
  assert.deepEqual(manifest.pose_atoms.map((pose) => pose.ordinal), [7, 6, 5, 4, 3, 2, 1]);
  assert.deepEqual(manifest.pose_atoms.map((pose) => pose.slug), [
    'au-cp7-ginga-rlb',
    'au-cp6-au-cp6',
    'au-cp5-au-cp5',
    'au-cp4-au-cp4',
    'au-cp3-au-cp3',
    'au-cp2-au-cp2',
    'au-cp1-ginga-rlb',
  ]);

  const svg = await readFile(path.join(outDir, 'au-front-strip.svg'), 'utf8');
  const cp7 = svg.indexOf('CP 7');
  const cp6 = svg.indexOf('CP 6');
  const cp1 = svg.indexOf('CP 1');
  assert.ok(cp7 !== -1 && cp6 !== -1 && cp1 !== -1);
  assert.ok(cp7 < cp6);
  assert.ok(cp6 < cp1);
});

test('CLI can render southpaw strips in source CP order when reverse order is not requested', async () => {
  const outDir = await mkdtemp(path.join(tmpdir(), 'capoeira-au-left-source-'));
  await execFileAsync(process.execPath, [
    'dist/src/cli.js',
    'au',
    '--southpaw',
    '--mode',
    'strip',
    '--out',
    outDir,
  ], {
    cwd: process.cwd(),
  });

  const manifest = JSON.parse(await readFile(path.join(outDir, 'manifest.json'), 'utf8')) as {
    id: string;
    cp_order: string;
    pose_atoms: Array<{ ordinal: number; slug: string }>;
  };
  assert.equal(manifest.id, 'au_left');
  assert.equal(manifest.cp_order, 'source');
  assert.deepEqual(manifest.pose_atoms.map((pose) => pose.ordinal), [1, 2, 3, 4, 5, 6, 7]);
  assert.deepEqual(manifest.pose_atoms.map((pose) => pose.slug), [
    'au_left-cp1-ginga-rlb-mirror',
    'au_left-cp2-au-cp2-mirror',
    'au_left-cp3-au-cp3-mirror',
    'au_left-cp4-au-cp4-mirror',
    'au_left-cp5-au-cp5-mirror',
    'au_left-cp6-au-cp6-mirror',
    'au_left-cp7-ginga-rlb-mirror',
  ]);
});

async function assertFile(filePath: string): Promise<void> {
  const fileStat = await stat(filePath);
  assert.ok(fileStat.isFile(), filePath);
}
