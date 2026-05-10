#!/usr/bin/env node

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { parseCapoeiraUniverseJson } from '../domain/schema.js';
import { buildRustGeometryGolden } from './rustGolden.js';

const DEFAULT_OUTPUT = 'tests/__goldens__/rust-geometry.json';

async function main(): Promise<void> {
  const inputPath = path.resolve(process.cwd(), 'content/movements/universe.json');
  const outputPath = path.resolve(process.cwd(), process.argv[2] ?? DEFAULT_OUTPUT);
  const universe = parseCapoeiraUniverseJson(JSON.parse(await readFile(inputPath, 'utf8')));
  const golden = buildRustGeometryGolden(universe);

  await mkdir(path.dirname(outputPath), { recursive: true });
  await writeFile(outputPath, `${JSON.stringify(golden, null, 2)}\n`, 'utf8');
  process.stdout.write(`Wrote ${path.relative(process.cwd(), outputPath)}\n`);
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  process.stderr.write(`Error: ${message}\n`);
  process.exit(1);
});

