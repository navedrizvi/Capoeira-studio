#!/usr/bin/env node

import { Array as Arr, Option } from 'effect';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { parseCapoeiraUniverseJson, resolveMovement } from './domain/schema.js';
import { resolveSequencia } from './domain/sequencia.js';
import { mirrorMotion, mirrorPose } from './domain/mirror.js';
import { computeProjectionBox } from './render/project.js';
import { renderMovementStripSvg, renderPoseSvgFromCanonical } from './render/svgRenderer.js';
import type { CpOrder, View } from './render/svgRenderer.js';

type CliOptions = {
  id: string;
  outDir: string;
  views: View[];
  mode: OutputMode;
  isSequencia: boolean;
  hideArrows: boolean;
  southpaw: boolean;
  cpOrder: CpOrder;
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

  // --southpaw: mirror the resolved movement at render time (no compiled mirror needed)
  if (options.southpaw && !options.isSequencia) {
    const r = resolved as import('./domain/types.js').ResolvedMovement;
    r.pose_atoms = r.pose_atoms.map(mirrorPose);
    r.id = `${r.id}_left`;
    if (r.name) r.name = `${r.name} (left)`;
    if (r.transitions) {
      for (const t of r.transitions) {
        t.from = `${t.from}_MIRROR`;
        t.to = `${t.to}_MIRROR`;
        if (t.motion) t.motion = mirrorMotion(t.motion);
      }
    }
    if (r.checkpoint_annotations) {
      for (const a of r.checkpoint_annotations) {
        a.pose = `${a.pose}_MIRROR`;
        if (a.display_motion && a.display_motion !== 'suppress') a.display_motion = mirrorMotion(a.display_motion);
      }
    }
  }

  const box = computeProjectionBox([...universe.pose_atoms, ...resolved.pose_atoms]);
  const panelEntries = orderedPanelEntries(resolved.pose_atoms, options.cpOrder);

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
    cp_order: options.cpOrder,
    domain_contract: options.isSequencia
      ? 'sequencia -> movement_composition -> resolved_render_strip'
      : 'pose_atoms -> reversible_movement_function -> resolved_render_view',
    projection_scope: 'global_universe',
    pose_atoms: panelEntries.map(({ pose, sourceIndex }) => ({
      id: pose.id,
      ordinal: sourceIndex + 1,
      slug: panelSlug(resolved.id, pose.id, sourceIndex),
      label: pose.label,
      role: pose.role,
      files: shouldWritePanels(options.mode)
        ? Object.fromEntries(options.views.map((view) => [view, `${view}/${panelSlug(resolved.id, pose.id, sourceIndex)}.svg`]))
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
      for (const { pose, sourceIndex } of panelEntries) {
        const poseId = pose.id;
        const fileName = `${panelSlug(resolved.id, poseId, sourceIndex)}.svg`;
        const outputPath = path.join(viewDir, fileName);
        const sequentialLabel = `CP ${sourceIndex + 1} - ${pose.label}`;
        writes.push(writeFile(outputPath, renderPoseSvgFromCanonical(pose, box, { labelOverride: sequentialLabel }), 'utf8'));
        written.push(outputPath);
      }
    }

    if (shouldWriteStrip(options.mode)) {
      const stripPath = path.join(outRoot, stripFileName(resolved.id, view, options.isSequencia));
      writes.push(writeFile(stripPath, renderMovementStripSvg(resolved, view, box, {
        showArrows: !options.hideArrows,
        cpOrder: options.cpOrder,
      }), 'utf8'));
      written.push(stripPath);
    }
  }

  const manifestPath = path.join(outRoot, 'manifest.json');
  writes.push(writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8'));
  written.push(manifestPath);

  const indexPath = path.join(outRoot, 'index.html');
  writes.push(writeFile(indexPath, renderIndexHtml(resolved.id, options.views, options.mode, panelEntries, options.isSequencia), 'utf8'));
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
  const firstArg = Option.getOrUndefined(Arr.head(args));

  if (firstArg === '--sequencia') {
    isSequencia = true;
    let i = 1;
    let next = Option.getOrUndefined(Arr.get(args, i));
    while (next !== undefined && !next.startsWith('--')) {
      movement_refs.push(next);
      i++;
      next = Option.getOrUndefined(Arr.get(args, i));
    }
    movementId = movement_refs.join('-');
    if (movement_refs.length === 0) {
      throw new Error('--sequencia requires at least one movement id');
    }
    args = args.slice(i);
  } else {
    movementId = firstArg ?? '';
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
  let hideArrows = false;
  let southpaw = false;
  let cpOrder: CpOrder = 'source';

  for (let index = 0; index < args.length; index += 1) {
    const arg = Option.getOrThrowWith(
      Arr.get(args, index),
      () => new Error(`Missing argument at index ${index}`),
    );
    if (arg === '--out') {
      outDir = readOptionValue(args, index, '--out');
      index += 1;
    } else if (arg === '--view') {
      viewArg = readOptionValue(args, index, '--view');
      index += 1;
    } else if (arg === '--mode') {
      modeArg = readOptionValue(args, index, '--mode');
      index += 1;
    } else if (arg === '--hide-arrows') {
      hideArrows = true;
    } else if (arg === '--southpaw') {
      southpaw = true;
    } else if (arg === '--reverse-cps') {
      cpOrder = 'reverse';
    } else if (arg === '--cp-order') {
      cpOrder = parseCpOrder(readOptionValue(args, index, '--cp-order'));
      index += 1;
    } else {
      throw new Error(`Unknown option: ${arg}`);
    }
  }

  const views = parseViews(viewArg);
  const mode = parseMode(modeArg);
  return { id: movementId, outDir, views, mode, isSequencia, hideArrows, southpaw, cpOrder, movement_refs };
}

function readOptionValue(args: string[], index: number, option: string): string {
  const value = Option.getOrUndefined(Arr.get(args, index + 1));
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

function parseCpOrder(value: string): CpOrder {
  if (value === 'source' || value === 'normal' || value === 'forward') return 'source';
  if (value === 'reverse' || value === 'reversed') return 'reverse';
  throw new Error('--cp-order must be one of source, reverse');
}

function renderIndexHtml(
  movementId: string,
  views: View[],
  mode: OutputMode,
  panelEntries: readonly { pose: { id: string }; sourceIndex: number }[],
  isSequencia: boolean,
): string {
  const sections = views.map((view) => {
    const label = `${movementId.toUpperCase()} - Front View`;
    if (shouldWriteStrip(mode)) {
      return `<section><h2>${label}</h2><img src="./${stripFileName(movementId, view, isSequencia)}" alt="${label} pose strip"></section>`;
    }
    const panels = panelEntries.map(({ pose, sourceIndex }) => {
      const fileName = `${view}/${panelSlug(movementId, pose.id, sourceIndex)}.svg`;
      return `<img src="./${fileName}" alt="${label} CP ${sourceIndex + 1} ${pose.id}">`;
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
  npm run cli -- au --cp-order reverse --mode strip
  npm run cli -- au --southpaw --cp-order reverse --mode strip
  npm run cli -- --sequencia au au --mode strip
`);
}

function orderedPanelEntries(
  poses: readonly import('./domain/types.js').CanonicalPose[],
  cpOrder: CpOrder,
): Array<{ pose: import('./domain/types.js').CanonicalPose; sourceIndex: number }> {
  const entries = poses.map((pose, sourceIndex) => ({ pose, sourceIndex }));
  return cpOrder === 'reverse' ? entries.reverse() : entries;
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
