import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import test from 'node:test';

const execFileAsync = promisify(execFile);

test('CLI renders encoded Au CP files under a stick-figure output directory', async () => {
  const outDir = await mkdtemp(path.join(tmpdir(), 'capoeira-au-'));
  await execFileAsync(process.execPath, ['dist/src/cli.js', 'au', '--out', outDir], {
    cwd: process.cwd(),
  });

  const expectedFiles = [
    'front/au-cp1.svg',
    'front/au-cp2.svg',
    'front/au-cp3.svg',
    'front/au-cp4.svg',
    'front/au-cp1-step-exit.svg',
    'au-front-strip.svg',
    'manifest.json',
    'index.html',
  ];

  for (const file of expectedFiles) {
    const fileStat = await stat(path.join(outDir, file));
    assert.ok(fileStat.isFile(), file);
  }

  const manifest = JSON.parse(await readFile(path.join(outDir, 'manifest.json'), 'utf8')) as {
    movement_id: string;
    renderer: string;
    generated_views: string[];
    canonical_poses: Array<{ slug: string; files: { front: string } }>;
  };
  assert.equal(manifest.movement_id, 'au');
  assert.equal(manifest.renderer, 'stick-figure-svg');
  assert.deepEqual(manifest.generated_views, ['front']);
  assert.deepEqual(
    manifest.canonical_poses.map((pose) => pose.slug),
    ['au-cp1', 'au-cp2', 'au-cp3', 'au-cp4', 'au-cp1-step-exit'],
  );
  assert.equal(manifest.canonical_poses[0].files.front, 'front/au-cp1.svg');
  assert.equal(await pathExists(path.join(outDir, 'back/au-cp1.svg')), false);
  assert.equal(await pathExists(path.join(outDir, 'au-back-strip.svg')), false);
});

test('CLI --mode strip writes one Au SVG strip with five poses to a custom directory', async () => {
  const outDir = path.join(process.cwd(), 'exports/test-runs/cli-strip');
  await rm(outDir, { recursive: true, force: true });

  await execFileAsync(process.execPath, [
    'dist/src/cli.js',
    'au',
    '--mode',
    'strip',
    '--view',
    'front',
    '--out',
    outDir,
  ], {
    cwd: process.cwd(),
  });

  await assertFile(path.join(outDir, 'au-front-strip.svg'));
  await assertFile(path.join(outDir, 'manifest.json'));
  await assertFile(path.join(outDir, 'index.html'));
  assert.equal(await pathExists(path.join(outDir, 'front/au-cp1.svg')), false);

  const strip = await readFile(path.join(outDir, 'au-front-strip.svg'), 'utf8');
  assert.equal(count(strip, 'data-panel-id='), 5);
  assert.match(strip, /data-strip-view="front"/);

  const manifest = JSON.parse(await readFile(path.join(outDir, 'manifest.json'), 'utf8')) as {
    output_mode: string;
    generated_views: string[];
    strips: { front: string };
    canonical_poses: Array<{ files: Record<string, string> }>;
  };
  assert.equal(manifest.output_mode, 'strip');
  assert.deepEqual(manifest.generated_views, ['front']);
  assert.equal(manifest.strips.front, 'au-front-strip.svg');
  assert.deepEqual(manifest.canonical_poses[0].files, {});
});

test('CLI --mode panels writes five encoded Au CP SVGs to a custom directory', async () => {
  const outDir = path.join(process.cwd(), 'exports/test-runs/cli-panels');
  await rm(outDir, { recursive: true, force: true });

  await execFileAsync(process.execPath, [
    'dist/src/cli.js',
    'au',
    '--mode',
    'panels',
    '--view',
    'front',
    '--out',
    outDir,
  ], {
    cwd: process.cwd(),
  });

  const expectedPanelFiles = [
    'front/au-cp1.svg',
    'front/au-cp2.svg',
    'front/au-cp3.svg',
    'front/au-cp4.svg',
    'front/au-cp1-step-exit.svg',
  ];

  for (const file of expectedPanelFiles) {
    await assertFile(path.join(outDir, file));
  }

  await assertFile(path.join(outDir, 'manifest.json'));
  await assertFile(path.join(outDir, 'index.html'));
  assert.equal(await pathExists(path.join(outDir, 'au-front-strip.svg')), false);

  const manifest = JSON.parse(await readFile(path.join(outDir, 'manifest.json'), 'utf8')) as {
    output_mode: string;
    generated_views: string[];
    strips: Record<string, string>;
    canonical_poses: Array<{ slug: string; files: { front: string } }>;
  };
  assert.equal(manifest.output_mode, 'panels');
  assert.deepEqual(manifest.generated_views, ['front']);
  assert.deepEqual(manifest.strips, {});
  assert.deepEqual(
    manifest.canonical_poses.map((pose) => pose.files.front),
    expectedPanelFiles,
  );
});

async function assertFile(filePath: string): Promise<void> {
  const fileStat = await stat(filePath);
  assert.ok(fileStat.isFile(), filePath);
}

async function pathExists(filePath: string): Promise<boolean> {
  try {
    await stat(filePath);
    return true;
  } catch (error) {
    if (error && typeof error === 'object' && 'code' in error && error.code === 'ENOENT') {
      return false;
    }
    throw error;
  }
}

function count(value: string, needle: string): number {
  return value.split(needle).length - 1;
}
