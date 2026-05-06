#!/usr/bin/env node
/**
 * npm run author:storyboard <movement_id>
 * Emits a markdown table showing the full recipe storyboard for a movement.
 */
import path from 'node:path';
import { loadPoseAtoms } from './build-universe-cli.js';
import { compileUniverse } from './compileUniverse.js';
import { movementDefinitions } from './movements/index.js';
import type { MovementRecipe } from './types.js';
import { universeMetadata } from './universeMetadata.js';
import { ACTION_VOCABULARY } from '../domain/types.js';

const movementId = process.argv[2];
if (!movementId) {
  console.error('Usage: npm run author:storyboard <movement_id>');
  process.exit(1);
}

const poseAtoms = await loadPoseAtoms(path.resolve('content/movements/poses'));
const universe = compileUniverse({ poseAtoms, movements: movementDefinitions, metadata: universeMetadata });

const movement = universe.movements.find((m) => m.id === movementId);
if (!movement) {
  console.error(`Movement '${movementId}' not found. Available: ${universe.movements.map((m) => m.id).join(', ')}`);
  process.exit(1);
}

const recipe = movementDefinitions.find((d): d is MovementRecipe => d.type === 'movement' && d.id === movementId);
const annotations = movement.checkpoint_annotations ?? [];

const rows = annotations.map((ann, i) => {
  const phase = ACTION_VOCABULARY[ann.action as keyof typeof ACTION_VOCABULARY]?.phase ?? '?';
  const transition = recipe?.sequence[i]?.transition;
  const momentum = transition?.momentum ?? '-';
  const required = ann.required ? 'true' : 'false';
  const label = ann.label ?? '-';
  return [
    String(ann.ordinal).padEnd(3),
    ann.pose.padEnd(32),
    ann.action.padEnd(20),
    phase.padEnd(10),
    momentum.padEnd(12),
    required.padEnd(8),
    label,
  ].join(' | ');
});

const header = [
  'ord'.padEnd(3),
  'pose'.padEnd(32),
  'action'.padEnd(20),
  'phase'.padEnd(10),
  'momentum'.padEnd(12),
  'required'.padEnd(8),
  'label',
].join(' | ');

const separator = [
  '---'.padEnd(3),
  '---'.padEnd(32),
  '---'.padEnd(20),
  '---'.padEnd(10),
  '---'.padEnd(12),
  '---'.padEnd(8),
  '---',
].join(' | ');

console.log(`\n## Storyboard: ${movement.name} (\`${movementId}\`)\n`);
console.log(`| ${header} |`);
console.log(`| ${separator} |`);
for (const row of rows) {
  console.log(`| ${row} |`);
}
console.log();

const traj = movement.weight_trajectory;
if (traj) {
  console.log(`### Weight trajectory`);
  console.log(`- net_lateral: ${traj.net_lateral}`);
  console.log(`- net_spin: ${traj.net_spin}`);
  if (traj.phases.length === 0) {
    console.log(`- phases: (none)`);
  } else {
    console.log(`- phases:`);
    for (const p of traj.phases) {
      const m = p.motion;
      const desc = m.kind === 'limb_arc'
        ? `${m.kind} ${m.limb} ${m.direction}`
        : m.kind === 'linear'
        ? `${m.kind} ${m.angle_degrees}° ${m.limb ?? ''}`
        : `${m.kind} ${m.direction}`;
      console.log(`    CP${p.from_ordinal} → CP${p.to_ordinal}: ${desc}`);
    }
  }
  console.log();
}
