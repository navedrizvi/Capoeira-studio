#!/usr/bin/env node

import { readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { compileUniverse } from './compileUniverse.js';
import { movementDefinitions } from './movements/index.js';
import type { AuthoredPoseAtom, PoseAtomsFile } from './types.js';
import { universeMetadata } from './universeMetadata.js';

async function main(): Promise<void> {
  const root = process.cwd();
  const poseDir = path.join(root, 'content/movements/poses');
  const outPath = path.join(root, 'content/movements/universe.json');
  const poseAtoms = await loadPoseAtoms(poseDir);
  const universe = compileUniverse({
    poseAtoms,
    movements: movementDefinitions,
    metadata: universeMetadata,
  });

  await writeFile(outPath, `${JSON.stringify(universe, null, 2)}\n`, 'utf8');
  process.stdout.write(`Generated ${path.relative(root, outPath)} from ${poseAtoms.length} pose atoms and ${movementDefinitions.length} movement recipes\n`);
}

export async function loadPoseAtoms(poseDir: string): Promise<AuthoredPoseAtom[]> {
  const preferredOrder = ['base.json', 'au.json', 'evasion.json', 'kicks.json'];
  const discovered = (await readdir(poseDir)).filter((fileName) => fileName.endsWith('.json'));
  const fileNames = [
    ...preferredOrder.filter((fileName) => discovered.includes(fileName)),
    ...discovered.filter((fileName) => !preferredOrder.includes(fileName)).sort(),
  ];
  const poseAtoms: AuthoredPoseAtom[] = [];
  for (const fileName of fileNames) {
    const filePath = path.join(poseDir, fileName);
    const parsed = JSON.parse(await readFile(filePath, 'utf8')) as PoseAtomsFile;
    if (!Array.isArray(parsed.pose_atoms)) {
      throw new Error(`${filePath} must contain a pose_atoms array`);
    }
    poseAtoms.push(...parsed.pose_atoms);
  }
  return poseAtoms;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error: unknown) => {
    const message = error instanceof Error ? error.message : String(error);
    process.stderr.write(`Error: ${message}\n`);
    process.exitCode = 1;
  });
}
