#!/usr/bin/env node

import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { compileUniverse } from './compileUniverse.js';
import { loadPoseAtoms } from './build-universe-cli.js';
import { movementDefinitions } from './movements/index.js';
import { universeMetadata } from './universeMetadata.js';

async function main(): Promise<void> {
  const root = process.cwd();
  const universePath = path.join(root, 'content/movements/universe.json');
  const poseAtoms = await loadPoseAtoms(path.join(root, 'content/movements/poses'));
  const expected = `${JSON.stringify(
    compileUniverse({ poseAtoms, movements: movementDefinitions, metadata: universeMetadata }),
    null,
    2,
  )}\n`;
  const current = await readFile(universePath, 'utf8');

  if (current !== expected) {
    process.stderr.write('content/movements/universe.json is stale. Run npm run author:build.\n');
    process.exitCode = 1;
    return;
  }

  process.stdout.write('content/movements/universe.json is fresh.\n');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error: unknown) => {
    const message = error instanceof Error ? error.message : String(error);
    process.stderr.write(`Error: ${message}\n`);
    process.exitCode = 1;
  });
}
