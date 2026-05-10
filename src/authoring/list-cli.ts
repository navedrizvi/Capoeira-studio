#!/usr/bin/env node
/**
 * npm run author:list [--scope=poses|movements|atoms] [--json] [--filter role=<role>] [--filter stance=<stance>] [--filter family=<family>]
 * Lists pose atoms or movements from the compiled universe.
 */
import path from 'node:path';
import { loadPoseAtoms } from './build-universe-cli.js';
import { compileUniverse } from './compileUniverse.js';
import { movementDefinitions } from './movements/index.js';
import { universeMetadata } from './universeMetadata.js';
import { parseCapoeiraUniverseJson } from '../domain/schema.js';

const args = process.argv.slice(2);

function getFlag(name: string): string | undefined {
  const entry = args.find((a) => a.startsWith(`--${name}=`));
  return entry ? entry.slice(name.length + 3) : undefined;
}

const scope = getFlag('scope') ?? 'movements';
const asJson = args.includes('--json');
const filters: Record<string, string> = {};
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--filter' && args[i + 1]) {
    const [k, v] = (args[i + 1] ?? '').split('=');
    if (k && v) filters[k] = v;
    i++;
  }
}

const poseAtoms = await loadPoseAtoms(path.resolve('content/movements/poses'));
const compiled = compileUniverse({ poseAtoms, movements: movementDefinitions, metadata: universeMetadata });
const universe = parseCapoeiraUniverseJson(compiled);

if (scope === 'poses' || scope === 'atoms') {
  let atoms = universe.pose_atoms;
  if (filters['role']) atoms = atoms.filter((a) => a.role === filters['role']);
  if (filters['stance']) atoms = atoms.filter((a) => a.stance.id === filters['stance']);
  if (filters['family']) {
    const fam = filters['family'].toLowerCase();
    atoms = atoms.filter((a) => a.id.toLowerCase().startsWith(fam) || a.label.toLowerCase().includes(fam));
  }
  const result = atoms.map((a) => ({ id: a.id, label: a.label, role: a.role, stance: a.stance.id }));
  if (asJson) {
    process.stdout.write(JSON.stringify(result, null, 2) + '\n');
  } else {
    for (const r of result) console.log(`${r.id.padEnd(40)} ${r.role.padEnd(22)} ${r.stance}`);
  }
} else {
  let movements = universe.movements;
  if (filters['family']) {
    const fam = filters['family'].toLowerCase();
    movements = movements.filter((m) => m.id.toLowerCase().includes(fam) || m.name.toLowerCase().includes(fam));
  }
  const result = movements.map((m) => ({
    id: m.id,
    name: m.name,
    kind: m.kind,
    parity: m.description?.landing_intent ?? null,
    mirror_of: m.mirror_of ?? null,
  }));
  if (asJson) {
    process.stdout.write(JSON.stringify(result, null, 2) + '\n');
  } else {
    for (const r of result) console.log(`${r.id.padEnd(40)} ${r.kind.padEnd(28)} ${r.mirror_of ? `mirror:${r.mirror_of}` : ''}`);
  }
}
