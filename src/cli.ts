#!/usr/bin/env node

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { parseCapoeiraUniverseJson, resolveMovement } from './domain/schema.js';
import { resolveSequencia } from './domain/sequencia.js';
import { computeProjectionBox } from './render/project.js';
import { renderMovementStripSvg, renderPoseSvgFromCanonical } from './render/svgRenderer.js';
import type { View } from './render/svgRenderer.js';

type CliOptions = {
  id: string;
  outDir: string;
  views: View[];
  mode: OutputMode;
  isSequencia: boolean;
  movement_refs?: string[];
};

type OutputMode = 'strip' | 'panels' | 'both';

async function main(): Promise<void> {
  const options = parseArgs(process.argv.slice(2));

  const movementPath = path.resolve(process.cwd(), 'content/movements/universe.json');
  const universe = parseCapoeiraUniverseJson(JSON.parse(await readFile(movementPath, 'utf8')));

  const resolved = options.isSequencia
    ? resolveSequencia(universe, { id: options.id, movement_refs: options.movement_refs ?? [] })
    : resolveMovement(universe, options.id);

  const box = computeProjectionBox([...universe.pose_atoms, ...resolved.pose_atoms]);

  const outRoot = path.resolve(process.cwd(), options.outDir);
  const written: string[] = [];
  const writes: Array<Promise<void>> = [];

  const displayName = 'name' in resolved ? resolved.name : resolved.id;
  const manifest: Record<string, unknown> = {
    id: resolved.id,
    name: displayName,
    renderer: 'stick-figure-svg',
    output_mode: options.mode,
    generated_views: options.views,
    domain_contract: options.isSequencia
      ? 'sequencia -> movement_composition -> resolved_render_strip'
      : 'pose_atoms -> reversible_movement_function -> resolved_render_view',
    projection_scope: 'global_universe',
    pose_atoms: resolved.pose_atoms.map((pose, index) => ({
      id: pose.id,
      ordinal: index + 1,
      slug: panelSlug(resolved.id, pose.id, index),
      label: pose.label,
      role: pose.role,
      files: shouldWritePanels(options.mode)
        ? Object.fromEntries(options.views.map((view) => [view, `${view}/${panelSlug(resolved.id, pose.id, index)}.svg`]))
        : {},
    })),
    strips: shouldWriteStrip(options.mode)
      ? Object.fromEntries(options.views.map((view) => [view, stripFileName(resolved.id, view, options.isSequencia)]))
      : {},
  };

  if ('movement_segments' in resolved) {
    manifest.movement_refs = resolved.movement_refs;
    manifest.movement_segments = resolved.movement_segments;
    manifest.stance_trace = resolved.stance_trace;
    manifest.entry_stance = resolved.entry_stance;
    manifest.exit_stance = resolved.exit_stance;
  } else {
    manifest.movement_id = resolved.id;
    manifest.movement_name = resolved.name;
    manifest.pose_interface = resolved.pose_interface;
  }

  await mkdir(outRoot, { recursive: true });

  for (const view of options.views) {
    const viewDir = path.join(outRoot, view);

    if (shouldWritePanels(options.mode)) {
      await mkdir(viewDir, { recursive: true });
      for (const [index, pose] of resolved.pose_atoms.entries()) {
        const poseId = pose.id;
        const fileName = `${panelSlug(resolved.id, poseId, index)}.svg`;
        const outputPath = path.join(viewDir, fileName);
        const sequentialLabel = `CP ${index + 1} - ${pose.label}`;
        writes.push(writeFile(outputPath, renderPoseSvgFromCanonical(pose, box, { labelOverride: sequentialLabel }), 'utf8'));
        written.push(outputPath);
      }
    }

    if (shouldWriteStrip(options.mode)) {
      const stripPath = path.join(outRoot, stripFileName(resolved.id, view, options.isSequencia));
      writes.push(writeFile(stripPath, renderMovementStripSvg(resolved, view, box), 'utf8'));
      written.push(stripPath);
    }
  }

  const manifestPath = path.join(outRoot, 'manifest.json');
  writes.push(writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8'));
  written.push(manifestPath);

  const indexPath = path.join(outRoot, 'index.html');
  writes.push(writeFile(indexPath, renderIndexHtml(resolved.id, options.views, options.mode, resolved.pose_atoms, options.isSequencia), 'utf8'));
  written.push(indexPath);

  await Promise.all(writes);

  process.stdout.write(`Rendered ${displayName} CP images to ${outRoot}\n`);
  for (const file of written) {
    process.stdout.write(`- ${path.relative(process.cwd(), file)}\n`);
  }
}

function parseArgs(args: string[]): CliOptions {
  let isSequencia = false;
  let movementId = '';
  let movement_refs: string[] = [];

  if (args[0] === '--sequencia') {
    isSequencia = true;
    let i = 1;
    while (i < args.length && !args[i].startsWith('--')) {
      movement_refs.push(args[i]);
      i++;
    }
    movementId = movement_refs.join('-');
    if (movement_refs.length === 0) {
      throw new Error('--sequencia requires at least one movement id');
    }
    args = args.slice(i);
  } else {
    movementId = args[0];
    if (!movementId || movementId === '--help' || movementId === '-h') {
      printHelp();
      process.exit(movementId ? 0 : 1);
    }
    args = args.slice(1);
  }

  let outDir = isSequencia
    ? `output-movements/_sequencias/${movementId}`
    : `output-movements/${movementId}/${movementId}/stick-figure`;
  let viewArg = 'front';
  let modeArg = 'both';

  for (let index = 0; index < args.length; index += 1) {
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
  return { id: movementId, outDir, views, mode, isSequencia, movement_refs };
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
  poses: readonly { id: string }[],
  isSequencia: boolean,
): string {
  const sections = views.map((view) => {
    const label = `${movementId.toUpperCase()} - Front View`;
    if (shouldWriteStrip(mode)) {
      return `<section><h2>${label}</h2><img src="./${stripFileName(movementId, view, isSequencia)}" alt="${label} pose strip"></section>`;
    }
    const panels = poses.map((pose, index) => {
      const fileName = `${view}/${panelSlug(movementId, pose.id, index)}.svg`;
      return `<img src="./${fileName}" alt="${label} CP ${index + 1} ${pose.id}">`;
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
  npm run cli -- <movement_id> [--mode strip|panels|both] [--out dir] [--view front]
  npm run cli -- --sequencia <m1> <m2> ... [--mode strip|panels|both] [--out dir] [--view front]

Examples:
  npm run cli -- au --mode strip --out output-movements/au/manual-runs/au-single-svg
  npm run cli -- --sequencia au au --mode strip
`);
}

function panelSlug(movementId: string, poseId: string, index: number): string {
  return `${movementId}-cp${index + 1}-${poseId.toLowerCase().replaceAll('_', '-')}`;
}

function stripFileName(id: string, view: View, isSequencia: boolean): string {
  return isSequencia ? `${view}-strip.svg` : `${id}-${view}-strip.svg`;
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
