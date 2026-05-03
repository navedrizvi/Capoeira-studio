import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdtemp, readFile, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import test from 'node:test';

const execFileAsync = promisify(execFile);

test('CLI renders encoded Au CP files', async () => {
  const outDir = await mkdtemp(path.join(tmpdir(), 'capoeira-au-'));
  await execFileAsync(process.execPath, ['dist/src/cli.js', 'au', '--out', outDir], {
    cwd: process.cwd(),
  });

  const expectedFiles = [
    'front/au-ginga-rlb.svg',
    'front/au-au-cp2.svg',
    'front/au-au-cp3.svg',
    'front/au-au-cp4.svg',
    'front/au-au-cp5.svg',
    'front/au-au-cp6.svg',
    'au-front-strip.svg',
  ];

  for (const file of expectedFiles) {
    const fileStat = await stat(path.join(outDir, file));
    assert.ok(fileStat.isFile(), file);
  }
});
