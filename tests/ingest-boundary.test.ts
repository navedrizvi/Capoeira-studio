import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';

test('VPI bounded context is not imported by runtime source outside src/ingest', async () => {
  const files = await listSourceFiles(path.resolve('src'));
  const offenders: string[] = [];

  for (const file of files) {
    const relative = path.relative(process.cwd(), file);
    if (relative.startsWith('src/ingest/')) continue;

    const source = await readFile(file, 'utf8');
    if (/\bfrom\s+['"][^'"]*\/ingest(?:\/[^'"]*)?\.js['"]/.test(source)) {
      offenders.push(relative);
    }
  }

  assert.deepEqual(offenders, [], `runtime source must not import src/ingest: ${offenders.join(', ')}`);
});

async function listSourceFiles(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = await Promise.all(entries.map(async (entry) => {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) return listSourceFiles(fullPath);
    return entry.isFile() && entry.name.endsWith('.ts') ? [fullPath] : [];
  }));
  return files.flat();
}
