#!/usr/bin/env node

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { parseCapoeiraUniverseJson, resolveMovement, assertAuCanonicalOrder, assertTransitions } from './domain/schema.js';
import { computeProjectionBox } from './render/project.js';
import { renderMovementStripSvg, renderPoseSvgFromCanonical } from './render/svgRenderer.js';
import type { View } from './render/svgRenderer.js';

type CliOptions = {
  movement: string;
  outDir: string;
  views: View[];
  mode: OutputMode;
};

type OutputMode = 'strip' | 'panels' | 'both';

async function main(): Promise<void> {
  const options = parseArgs(process.argv.slice(2));

  const movementPath = path.resolve(process.cwd(), 'content/movements/universe.json');
  const universe = parseCapoeiraUniverseJson(JSON.parse(await readFile(movementPath, 'utf8')));
  const movement = resolveMovement(universe, options.movement);
  
  // DOMAIN REASONING: Use the entire universe to compute the projection box.
  // This ensures that building blocks (like GINGA_RLB) look identical and consistent 
  // regardless of which movement strip they appear in.
  const box = computeProjectionBox(universe.pose_atoms);

  // Replicate specific validation from schema.ts
  if (movement.id === 'au') {
    assertAuCanonicalOrder(movement);
    assertTransitions(movement);
  }

  const outRoot = path.resolve(process.cwd(), options.outDir);
  const poseOrder = movement.pose_atoms.map((pose) => pose.id);
  const written: string[] = [];
  const writes: Array<Promise<void>> = [];
  
  const manifest = {
    movement_id: movement.id,
    movement_name: movement.name,
    renderer: 'stick-figure-svg',
    output_mode: options.mode,
    generated_views: options.views,
    domain_contract: 'pose_atoms -> reversible_movement_function -> resolved_render_view',
    projection_scope: 'global_universe',
    pose_interface: movement.pose_interface,
    pose_atoms: movement.pose_atoms.map((pose) => ({
      id: pose.id,
      slug: poseSlug(movement.id, pose.id),
      label: pose.label,
      role: pose.role,
      files: shouldWritePanels(options.mode)
        ? Object.fromEntries(options.views.map((view) => [view, `${view}/${poseSlug(movement.id, pose.id)}.svg`]))
        : {},
    })),
    strips: shouldWriteStrip(options.mode)
      ? Object.fromEntries(options.views.map((view) => [view, `${movement.id}-${view}-strip.svg`]))
      : {},
  };

  await mkdir(outRoot, { recursive: true });

  for (const view of options.views) {
    const viewDir = path.join(outRoot, view);

    if (shouldWritePanels(options.mode)) {
      await mkdir(viewDir, { recursive: true });
      for (const [index, pose] of movement.pose_atoms.entries()) {
        const poseId = pose.id;
        const fileName = `${poseSlug(movement.id, poseId)}.svg`;
        const outputPath = path.join(viewDir, fileName);
        const sequentialLabel = `CP ${index + 1} - ${pose.label}`;
        writes.push(writeFile(outputPath, renderPoseSvgFromCanonical(pose, box, { labelOverride: sequentialLabel }), 'utf8'));
        written.push(outputPath);
      }
    }

    if (shouldWriteStrip(options.mode)) {
      const stripPath = path.join(outRoot, `${movement.id}-${view}-strip.svg`);
      writes.push(writeFile(stripPath, renderMovementStripSvg(movement, view, box), 'utf8'));
      written.push(stripPath);
    }
  }

  const manifestPath = path.join(outRoot, 'manifest.json');
  writes.push(writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8'));
  written.push(manifestPath);

  const indexPath = path.join(outRoot, 'index.html');
  writes.push(writeFile(indexPath, renderIndexHtml(movement.id, options.views, options.mode, poseOrder), 'utf8'));
  written.push(indexPath);

  await Promise.all(writes);

  process.stdout.write(`Rendered ${movement.name} CP images to ${outRoot}\n`);
  for (const file of written) {
    process.stdout.write(`- ${path.relative(process.cwd(), file)}\n`);
  }
}

function parseArgs(args: string[]): CliOptions {
  const movement = args[0];
  if (!movement || movement === '--help' || movement === '-h') {
    printHelp();
    process.exit(movement ? 0 : 1);
  }

  let outDir = `output-movements/${movement}/${movement}/stick-figure`;
  let viewArg = 'front';
  let modeArg = 'both';

  for (let index = 1; index < args.length; index += 1) {
    const arg = args[index];
    if (arg === '--out') {
      outDir = readOptionValue(args, index, '--out');
      index += 1;
    } else if (arg === '--view') {
      viewArg = readOptionValue(args, index, '--view');
      index += 1;
    } else if (arg === '--mode') {
      modeArg = readOptionValue(args, index, '--mode');
      index += 1;
    } else {
      throw new Error(`Unknown option: ${arg}`);
    }
  }

  const views = parseViews(viewArg);
  const mode = parseMode(modeArg);
  return { movement, outDir, views, mode };
}

function readOptionValue(args: string[], index: number, option: string): string {
  const value = args[index + 1];
  if (!value) {
    throw new Error(`${option} requires a value`);
  }
  return value;
}

function parseViews(value: string): View[] {
  if (value === 'front') return [value];
  throw new Error('--view currently supports only front');
}

function parseMode(value: string): OutputMode {
  if (value === 'strip' || value === 'panels' || value === 'both') return value;
  throw new Error('--mode must be one of strip, panels, both');
}

function renderIndexHtml(
  movementId: string,
  views: View[],
  mode: OutputMode,
  poseOrder: readonly string[],
): string {
  const sections = views.map((view) => {
    const label = `${movementId.toUpperCase()} - Front View`;
    if (shouldWriteStrip(mode)) {
      return `<section><h2>${label}</h2><img src="./${movementId}-${view}-strip.svg" alt="${label} pose strip"></section>`;
    }
    const panels = poseOrder.map((poseId) => {
      const fileName = `${view}/${poseSlug(movementId, poseId)}.svg`;
      return `<img src="./${fileName}" alt="${label} ${poseId}">`;
    }).join('');
    return `<section><h2>${label}</h2><div class="panel-grid">${panels}</div></section>`;
  }).join('\n');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${movementId.toUpperCase()} Pose Strip</title>
  <style>
    body { margin: 32px; font-family: system-ui, -apple-system, Segoe UI, sans-serif; background: #f4efe2; color: #1f1f1f; }
    main { display: grid; gap: 28px; }
    section { overflow-x: auto; }
    h1, h2 { margin: 0 0 12px; }
    img { display: block; max-width: none; }
    .panel-grid { display: flex; gap: 18px; }
  </style>
</head>
<body>
  <main>
    <h1>${movementId.toUpperCase()} Canonical Pose Strip</h1>
    ${sections}
  </main>
</body>
</html>
`;
}

function printHelp(): void {
  process.stdout.write(`Usage:
  npm run cli -- au [--mode strip|panels|both] [--out output-movements/au/au/stick-figure] [--view front]

Examples:
  npm run cli -- au --mode strip --out output-movements/au/manual-runs/au-single-svg
  npm run cli -- au --mode panels --out output-movements/au/manual-runs/au-panels
`);
}

function poseSlug(movementId: string, poseId: string): string {
  return `${movementId}-${poseId.toLowerCase().replaceAll('_', '-')}`;
}

function shouldWritePanels(mode: OutputMode): boolean {
  return mode === 'panels' || mode === 'both';
}

function shouldWriteStrip(mode: OutputMode): boolean {
  return mode === 'strip' || mode === 'both';
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  process.stderr.write(`Error: ${message}\n`);
  process.exit(1);
});
