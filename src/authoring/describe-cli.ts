#!/usr/bin/env node
/**
 * npm run author:describe <id>
 * Returns a compact card for a pose atom or movement. Output ≤2 KB JSON.
 */
import path from 'node:path';
import { loadPoseAtoms } from './build-universe-cli.js';
import { compileUniverse } from './compileUniverse.js';
import { movementDefinitions } from './movements/index.js';
import { universeMetadata } from './universeMetadata.js';
import { parseCapoeiraUniverseJson } from '../domain/schema.js';
import type { AuthoredPoseAtom } from './types.js';
import type { PoseProvenance } from '../domain/types.js';

const id = process.argv[2];
if (!id) {
  console.error('Usage: npm run author:describe <id>');
  process.exit(1);
}

const poseAtoms = await loadPoseAtoms(path.resolve('content/movements/poses'));
const compiled = compileUniverse({ poseAtoms, movements: movementDefinitions, metadata: universeMetadata });
const universe = parseCapoeiraUniverseJson(compiled);

const pose = universe.pose_atoms.find((a) => a.id === id);
if (pose) {
  const raw = poseAtoms.find((a) => a.id === id) as AuthoredPoseAtom | undefined;
  // ACI.4: `description` is now authored on every atom — either a block or
  // the literal `null` marker for deliberately-abstract schematic atoms. The
  // CLI surface preserves that distinction (null = deliberate abstraction).
  const description = raw && 'description' in raw ? raw.description ?? null : null;
  const card = {
    kind: 'pose',
    id: pose.id,
    label: pose.label,
    role: pose.role,
    stance: pose.stance,
    markers: pose.markers,
    derived_from: pose.derived_from ?? null,
    provenance: describeProvenance(pose.provenance),
    description,
  };
  process.stdout.write(JSON.stringify(card, null, 2) + '\n');
  process.exit(0);
}

const movement = universe.movements.find((m) => m.id === id);
if (movement) {
  const card = {
    kind: 'movement',
    id: movement.id,
    name: movement.name,
    kind_type: movement.kind,
    parameters: movement.parameters,
    pose_interface: movement.pose_interface,
    mirror_of: movement.mirror_of ?? null,
    parity: movement.description?.landing_intent ?? null,
    description: movement.description ?? null,
    weight_trajectory: movement.weight_trajectory ?? null,
    transitions_summary: (movement.transitions ?? []).map((t) => ({
      from: t.from,
      to: t.to,
      motion: t.motion ?? null,
    })),
  };
  process.stdout.write(JSON.stringify(card, null, 2) + '\n');
  process.exit(0);
}

console.error(`'${id}' not found. Use 'npm run author:list' to see available ids.`);
process.exit(1);

function describeProvenance(provenance: PoseProvenance): Record<string, string> {
  if (provenance.kind === 'hand_authored') return { kind: 'hand_authored' };
  return {
    kind: 'captured',
    source_image: provenance.source.image_path,
    ingest_method: provenance.source.ingest_method,
    captured_at: provenance.source.captured_at,
    author: provenance.author,
  };
}
