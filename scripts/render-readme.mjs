import { readFile, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import fs from 'node:fs';

const README_RENDER_ROWS = [
  { id: 'ginga', label: 'Ginga (Paralela)', alt: 'Ginga Paralela front pose strip' },
  { id: 'ginga_cocorinha', label: 'Ginga (Cocorinha)', alt: 'Ginga Cocorinha front pose strip' },
  { id: 'au', label: 'Au', alt: 'Au front pose strip' },
  { id: 'au_de_uma_mao', label: 'Au de uma mão', alt: 'Au de uma mão front pose strip' },
  { id: 'au_sem_mao', label: 'Au sem mão', alt: 'Au sem mão front pose strip' },
  { id: 'beija_flor', label: 'Beija-flor', alt: 'Beija-flor front pose strip' },
  { id: 'meia_lua_de_frente', label: 'Meia Lua de Frente', alt: 'Meia Lua de Frente front pose strip' },
  { id: 'esquiva_de_lado', label: 'Esquiva de Lado', alt: 'Esquiva de Lado front pose strip' },
  { id: 'step_fienta', label: 'Step Fienta', alt: 'Step Fienta front pose strip' },
  { id: 'step_fienta_step_forward', label: 'Step Fienta - Step Forward', alt: 'Step Fienta Step Forward front pose strip' },
  { id: 'queixada', label: 'Queixada', alt: 'Queixada front pose strip' },
  { id: 'bencao', label: 'Bênção', alt: 'Bencao front pose strip' },
];

const SOUTHPAW_RENDER_ROWS = [
  { id: 'ginga', outId: 'ginga_left', label: 'Ginga (Paralela)', alt: 'Ginga Paralela (left) front pose strip' },
  { id: 'ginga_cocorinha', outId: 'ginga_cocorinha_left', label: 'Ginga (Cocorinha)', alt: 'Ginga Cocorinha (left) front pose strip' },
  { id: 'au', outId: 'au_left', label: 'Au', alt: 'Au (left) front pose strip' },
  { id: 'au_de_uma_mao', outId: 'au_de_uma_mao_left', label: 'Au de uma mão', alt: 'Au de uma mão (left) front pose strip' },
  { id: 'au_sem_mao', outId: 'au_sem_mao_left', label: 'Au sem mão', alt: 'Au sem mão (left) front pose strip' },
  { id: 'beija_flor', outId: 'beija_flor_left', label: 'Beija-flor', alt: 'Beija-flor (left) front pose strip' },
  { id: 'meia_lua_de_frente', outId: 'meia_lua_de_frente_left', label: 'Meia Lua de Frente', alt: 'Meia Lua de Frente (left) front pose strip' },
  { id: 'esquiva_de_lado', outId: 'esquiva_de_lado_left', label: 'Esquiva de Lado', alt: 'Esquiva de Lado (left) front pose strip' },
  { id: 'step_fienta', outId: 'step_fienta_left', label: 'Step Fienta', alt: 'Step Fienta (left) front pose strip' },
  { id: 'step_fienta_step_forward', outId: 'step_fienta_step_forward_left', label: 'Step Fienta - Step Forward', alt: 'Step Fienta Step Forward (left) front pose strip' },
  { id: 'queixada', outId: 'queixada_left', label: 'Queixada', alt: 'Queixada (left) front pose strip' },
  { id: 'bencao', outId: 'bencao_left', label: 'Bênção', alt: 'Bencao (left) front pose strip' },
];

const README_TODO_ROWS = [
  'Martelo - front leg - land sideways',
  'Martelo - front leg - land back',
  'Martelo - back leg - land sideways',
  'Martelo - back leg - land back',
  'Chapa',
  'Armada',
  'Meia Lua de Compasso - two hands',
  'Meia Lua de Compasso - one hand',
];

async function main() {
  const universePath = path.resolve(process.cwd(), 'content/movements/universe.json');
  const universe = JSON.parse(await readFile(universePath, 'utf8'));
  const movements = universe.movements;
  const movementById = new Map(movements.map((movement) => [movement.id, movement]));
  const movementsToRender = README_RENDER_ROWS.map((row) => movementById.get(row.id));
  for (const row of README_RENDER_ROWS) {
    if (!movementById.has(row.id)) {
      throw new Error(`README render row references missing movement ${row.id}`);
    }
  }
  for (const row of SOUTHPAW_RENDER_ROWS) {
    if (!movementById.has(row.id)) {
      throw new Error(`Southpaw render row references missing base movement ${row.id}`);
    }
  }

  console.log('Cleaning README artifacts...');
  const baseOutDir = path.resolve(process.cwd(), 'output-movements');
  
  // Clean all test-runs directories
  const walkAndClean = (dir) => {
    if (!fs.existsSync(dir)) return;
    const items = fs.readdirSync(dir);
    for (const item of items) {
      const fullPath = path.join(dir, item);
      if (fs.statSync(fullPath).isDirectory()) {
        if (item === 'test-runs') {
          fs.rmSync(fullPath, { recursive: true, force: true });
        } else {
          walkAndClean(fullPath);
        }
      }
    }
  };
  walkAndClean(baseOutDir);

  console.log('Rendering movements...');
  for (const m of movementsToRender) {
    process.stdout.write(`  ${m.id}... `);
    execFileSync(process.execPath, [
      'dist/src/cli.js',
      m.id,
      '--mode',
      'strip',
      '--out',
      `output-movements/${m.id}/test-runs/cli-strip`,
    ], { stdio: 'ignore' });
    console.log('DONE');
  }

  console.log('Rendering southpaw movements...');
  for (const row of SOUTHPAW_RENDER_ROWS) {
    process.stdout.write(`  ${row.outId}... `);
    execFileSync(process.execPath, [
      'dist/src/cli.js',
      row.id,
      '--southpaw',
      '--cp-order',
      'reverse',
      '--mode',
      'strip',
      '--out',
      `output-movements/${row.outId}/test-runs/cli-strip`,
    ], { stdio: 'ignore' });
    console.log('DONE');
  }

  console.log('Rendering special artifacts...');
  execFileSync(process.execPath, [
    'dist/src/cli.js',
    'au',
    '--mode',
    'panels',
    '--out',
    'output-movements/au/test-runs/cli-panels',
  ], { stdio: 'ignore' });
  console.log('  au panels DONE');

  console.log('Updating README glossary...');
  let readme = await readFile('README.md', 'utf8');

  const existingLabels = new Map(); // id -> label
  const rowRegex = /^\|\s*([^|]+?)\s*\|\s*(.*?)\s*\|/gm;
  let match;
  while ((match = rowRegex.exec(readme)) !== null) {
    const label = match[1].trim();
    const renderCol = match[2].trim();
    if (label === 'Movement') continue; // skip header
    if (label === '---') continue; // skip separator
    // Extract ID from <img src="output-movements/ID/...">
    const idMatch = /output-movements\/([^/]+)\//.exec(renderCol);
    if (idMatch) {
      existingLabels.set(idMatch[1], label);
    }
  }
  
  const startMarker = '## Movement Glossary';
  const glossaryHeading = /^#{1,2} Movement Glossary$/m;
  const tableHeader = '\n\nOrthodox stance (RLB):\n\n| Movement | Render |\n| --- | --- |';
  const renderedRows = README_RENDER_ROWS.map(({ id, label, alt }) => {
    const stripPath = `output-movements/${id}/test-runs/cli-strip/${id}-front-strip.svg`;
    const resolvedLabel = existingLabels.get(id) || label;
    return `| ${resolvedLabel} | <img src="${stripPath}" alt="${alt}"> |`;
  });
  const todoRows = README_TODO_ROWS.map((label) => `| ${label} |  |`);
  const orthodoxRows = [...renderedRows, ...todoRows].join('\n');

  const southpawHeader = '\n\nSouthpaw stance (LFB)- read right to left:\n\n| Movement | Render |\n| --- | --- |';
  const southpawRows = SOUTHPAW_RENDER_ROWS.map(({ outId, label, alt }) => {
    const stripPath = `output-movements/${outId}/test-runs/cli-strip/${outId}-front-strip.svg`;
    return `| ${label} | <img src="${stripPath}" alt="${alt}"> |`;
  }).join('\n');

  const newGlossary = `${startMarker}${tableHeader}\n${orthodoxRows}${southpawHeader}\n${southpawRows}\n\n`;
  
  // Replace everything from startMarker to the next major section or end of file
  const nextSection = /^# /m;
  const glossaryMatch = glossaryHeading.exec(readme);
  if (!glossaryMatch || glossaryMatch.index === undefined) {
    readme = `${readme.trimEnd()}\n\n${newGlossary}`;
  } else {
    const glossaryStart = glossaryMatch.index;
    const afterGlossary = readme.slice(glossaryStart + glossaryMatch[0].length);
    const nextSectionMatch = nextSection.exec(afterGlossary);
    const glossaryEnd = nextSectionMatch
      ? glossaryStart + glossaryMatch[0].length + nextSectionMatch.index
      : readme.length;
    readme = `${readme.slice(0, glossaryStart)}${newGlossary}${readme.slice(glossaryEnd).replace(/^\n+/, '\n')}`;
    let searchOffset = glossaryStart + newGlossary.length;
    let duplicateMatch = glossaryHeading.exec(readme.slice(searchOffset));
    while (duplicateMatch && duplicateMatch.index !== undefined) {
      const duplicateStart = searchOffset + duplicateMatch.index;
      const afterDuplicate = readme.slice(duplicateStart + duplicateMatch[0].length);
      const duplicateNextSection = nextSection.exec(afterDuplicate);
      const duplicateEnd = duplicateNextSection
        ? duplicateStart + duplicateMatch[0].length + duplicateNextSection.index
        : readme.length;
      readme = `${readme.slice(0, duplicateStart).trimEnd()}\n${readme.slice(duplicateEnd).replace(/^\n+/, '')}`;
      duplicateMatch = glossaryHeading.exec(readme.slice(searchOffset));
    }
  }

  readme = readme.trimEnd() + '\n';
  await writeFile('README.md', readme, 'utf8');
  console.log('  README.md DONE');

  console.log('README artifacts refreshed.');
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
