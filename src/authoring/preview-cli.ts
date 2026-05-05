#!/usr/bin/env node
/**
 * npm run author:preview <pose_id>
 * Renders a single 220×260 SVG of one pose (front view) and writes it to stdout or a file.
 */
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { loadPoseAtoms } from './build-universe-cli.js';
import { compileUniverse } from './compileUniverse.js';
import { movementDefinitions } from './movements/index.js';
import { universeMetadata } from './universeMetadata.js';
import { parseCapoeiraUniverseJson } from '../domain/schema.js';
import { computeProjectionBox, projectPose } from '../render/project.js';
import { renderPoseSvgFromCanonical } from '../render/svgRenderer.js';

const poseId = process.argv[2];
const outFile = process.argv[3];

if (!poseId) {
  console.error('Usage: npm run author:preview <pose_id> [output.svg]');
  process.exit(1);
}

const poseAtoms = await loadPoseAtoms(path.resolve('content/movements/poses'));
const compiled = compileUniverse({ poseAtoms, movements: movementDefinitions, metadata: universeMetadata });
const universe = parseCapoeiraUniverseJson(compiled);

const pose = universe.pose_atoms.find((p) => p.id === poseId);
if (!pose) {
  console.error(`Pose '${poseId}' not found. Available: ${universe.pose_atoms.map((p) => p.id).join(', ')}`);
  process.exit(1);
}

const box = computeProjectionBox([pose]);
const svg = renderPoseSvgFromCanonical(pose, box, { showLabels: true, labelOverride: pose.label });

if (outFile) {
  await writeFile(outFile, svg, 'utf8');
  console.log(`Wrote ${outFile}`);
} else {
  process.stdout.write(svg);
}
