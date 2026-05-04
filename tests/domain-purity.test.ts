import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const FILES_THAT_MUST_BE_BROWSER_SAFE = [
  'src/domain/types.ts',
  'src/domain/schema.ts',
  'src/domain/sequencia.ts',
  'src/domain/mirror.ts',
  'src/domain/index.ts',
];

test('domain layer does not import from node:* or fs', async () => {
  for (const file of FILES_THAT_MUST_BE_BROWSER_SAFE) {
    const source = await readFile(file, 'utf8');
    assert.doesNotMatch(source, /from\s+['"]node:/, `${file} imports from node:*`);
    assert.doesNotMatch(source, /from\s+['"]fs['"]/, `${file} imports from fs`);
    assert.doesNotMatch(source, /from\s+['"]path['"]/, `${file} imports from path`);
    assert.doesNotMatch(source, /require\(['"]node:/, `${file} requires node:*`);
  }
});
