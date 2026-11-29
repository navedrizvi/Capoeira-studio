import { readFile, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import fs from 'node:fs';
import { movementDefinitions } from '../dist/src/authoring/movements/index.js';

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
  { id: 'martelo_front_sideways', label: 'Martelo - front leg - land in paralela', alt: 'Front-leg Martelo landing in paralela before returning to ginga' },
  { id: 'martelo_front_back', label: 'Martelo - front leg - land back', alt: 'Front-leg Martelo ending with the kicking leg back' },
  { id: 'martelo_back_sideways', label: 'Martelo - back leg - land in paralela', alt: 'Back-leg Martelo landing in paralela before returning to ginga' },
  { id: 'martelo_back_back', label: 'Martelo - back leg - land back', alt: 'Back-leg Martelo ending with the kicking leg back' },
  { id: 'chapa', label: 'Chapa', alt: 'Front-leg Chapa landing in paralela before returning to ginga' },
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
  { id: 'martelo_front_sideways', outId: 'martelo_front_sideways_left', label: 'Martelo - front leg - land in paralela', alt: 'Mirrored front-leg Martelo landing in paralela before returning to ginga' },
  { id: 'martelo_front_back', outId: 'martelo_front_back_left', label: 'Martelo - front leg - land back', alt: 'Mirrored front-leg Martelo ending with the kicking leg back' },
  { id: 'martelo_back_sideways', outId: 'martelo_back_sideways_left', label: 'Martelo - back leg - land in paralela', alt: 'Mirrored back-leg Martelo landing in paralela before returning to ginga' },
  { id: 'martelo_back_back', outId: 'martelo_back_back_left', label: 'Martelo - back leg - land back', alt: 'Mirrored back-leg Martelo ending with the kicking leg back' },
  { id: 'chapa', outId: 'chapa_left', label: 'Chapa', alt: 'Mirrored front-leg Chapa landing in paralela before returning to ginga' },
];

const README_TODO_ROWS = [
  'Armada',
  'Meia Lua de Compasso - two hands',
  'Meia Lua de Compasso - one hand',
];

// Abstract/philosophical English translations and capoeira-cultural notes
// for every movement rendered in the README glossary. Keyed by the declared
// (canonical) display label — not the resolved-from-README label — so the
// orthodox and southpaw tables both look up the same entry.
//
// CONTRACT: every label in README_RENDER_ROWS + SOUTHPAW_RENDER_ROWS +
// README_TODO_ROWS MUST have an entry here. `assertMovementMetaComplete`
// below fails loudly if one is missing. When adding a new movement, add
// its meta here too — see specs/agents/authoring-new-movement.md.
//
// - translation: short abstract/philosophical English phrase for the
//   table's Meaning column. Plain text only (no markdown/pipes).
// - note: 1-3 sentence cultural/historical blurb. Used in the
//   "Cultural Notes" subsection below the tables.
const MOVEMENT_META = {
  'Ginga (Paralela)': {
    translation: 'the sway (from gingar, to rock) — capoeira\'s foundational step',
    note: 'The ginga is capoeira\'s foundational rocking step and the rhythm-keeper of every game. It embodies the art\'s central cunning — never be still, never offer a fixed target — and is the phrase every other movement enters from and exits back into. The Paralela variant rests briefly with the feet parallel.',
  },
  'Ginga (Cocorinha)': {
    translation: 'ginga into the little squat',
    note: 'Cocorinha means "little squat." In this variant the player drops into a low crouch as part of the ginga rhythm — a position as old as capoeira itself: low to the ground, small target, hands ready, close to the earth. Often used to rest, to disappear under an attack, or to reset the game.',
  },
  'Au': {
    translation: 'cartwheel (inversion as evasion and attack)',
    note: 'The aú is capoeira\'s signature cartwheel — simultaneously evasion, inversion, and offense. Like most of capoeira\'s inverted vocabulary, it descends from the Angolan engolo tradition, where upside-down postures carried ancestral and spiritual weight. Going inverted in the roda is both a practical counter and a statement: it reorders who controls the space.',
  },
  'Au de uma mão': {
    translation: 'cartwheel on one hand',
    note: 'A one-handed aú. Reducing the contact to a single hand showcases leveza (lightness) and axis control, and historically this virtuosity was part of the mandinga — the trickster-magic aesthetic prized in the roda. The remaining free hand stays ready to strike or post.',
  },
  'Au sem mão': {
    translation: 'cartwheel without hands (aerial)',
    note: 'An aerial aú with no hand contact — a purely airborne cartwheel. A modern Regional/Contemporânea flourish that pushes capoeira\'s inverted vocabulary toward acrobatic spectacle while preserving the shape of the traditional aú.',
  },
  'Beija-flor': {
    translation: 'hummingbird (a suspended cartwheel-kick)',
    note: 'Beija-flor means "hummingbird." In capoeira it names a variant of the aú batido (cartwheel kick) in which the player seems to pause upside-down, kicking-leg extended, as if hovering. The image is the hummingbird itself: motionless speed, stillness that hides an attack.',
  },
  'Meia Lua de Frente': {
    translation: 'front half-moon (inside crescent kick)',
    note: 'A crescent kick whose leg traces a half-moon arc from the inside to the outside of the body. One of the first kicks taught in capoeira and the structural root of a whole crescent family — queixada is its mirror, armada its spinning extension, meia lua de compasso its inverted pivot version. The astronomy in the name is typical of capoeira\'s lyrical body-mechanics vocabulary.',
  },
  'Esquiva de Lado': {
    translation: 'sideways dodge (lateral evasion)',
    note: 'Esquiva is the capoeira family of evasions. Capoeira rarely blocks — it bends, ducks, and reappears elsewhere — and the esquiva is the defining defensive gesture that makes that possible. The lateral esquiva steps off the line of attack while keeping the ginga\'s swing alive.',
  },
  'Step Fienta': {
    translation: 'feint step (from finta, to feint)',
    note: 'A deceptive step that suggests one intention and delivers another. Not a traditional named movement but a teaching drill that isolates capoeira\'s core ethic of malícia — the principled use of trickery. (The target user-facing spelling is "Step Finta"; the current ID retains the legacy "Fienta" per specs/movement-glossary.md.)',
  },
  'Step Fienta - Step Forward': {
    translation: 'feint step, committing forward',
    note: 'The forward-committed variant of the feint step: the same malícia, but with the feint followed by a deliberate advance that closes distance on the opponent.',
  },
  'Queixada': {
    translation: 'jaw / jawbone (strike)',
    note: 'An outside crescent kick named for its target — the opponent\'s jaw. Structurally the mirror of the meia lua de frente (it sweeps outside-to-inside instead of inside-to-outside) and one of the foundational kicks codified in Mestre Bimba\'s Capoeira Regional.',
  },
  'Bênção': {
    translation: 'blessing (an ironic name)',
    note: 'A straight front push-kick delivered with the sole of the foot, as if pushing the opponent away. The name is ironic: oral tradition records that enslaved Brazilians were made to bow and receive "blessings" from slave owners, and the kick is delivered from that same bowed posture — the forced blessing turned into a weapon that moves the one giving it.',
  },
  'Martelo - front leg - land in paralela': {
    translation: 'hammer (roundhouse) — front leg into paralela',
    note: 'Martelo means "hammer" and is part of the Capoeira Regional vocabulary. This version lands in paralela, then moves the original front leg back for the next ginga.',
  },
  'Martelo - front leg - land back': {
    translation: 'hammer (roundhouse) — front leg, landing back',
    note: 'The original front foot becomes the rear foot on landing. The next ginga starts on the opposite side.',
  },
  'Martelo - back leg - land in paralela': {
    translation: 'hammer (roundhouse) — back leg into paralela',
    note: 'The original rear foot lands beside the support foot in paralela, then returns behind it for the next ginga.',
  },
  'Martelo - back leg - land back': {
    translation: 'hammer (roundhouse) — back leg, landing back',
    note: 'The original rear foot returns behind the support foot. Ginga resumes on the starting side.',
  },
  'Chapa': {
    translation: 'plate / sole of the foot (side / push kick)',
    note: 'Chapa means "plate" and refers to the sole of the foot used in the straight push.',
  },
  'Armada': {
    translation: 'armed (the body weaponized by rotation)',
    note: 'A full 360° spinning outside crescent kick. The name literally means "armed" — the body is turned into a weapon through the rotation itself. Also called meia-lua de costas ("back half-moon"), and one of the signature kicks of Capoeira Regional.',
  },
  'Meia Lua de Compasso - two hands': {
    translation: 'compass half-moon (two-handed support)',
    note: 'Named for the drafting compass: the supporting hand plants on the ground as the pivot (the compass\'s fixed leg) while the kicking leg swings out in a wide half-moon arc (the drawing leg). The two-handed version — both hands posted — is the teaching-standard form, and the safer, more stable entry into what is arguably capoeira\'s most iconic kick.',
  },
  'Meia Lua de Compasso - one hand': {
    translation: 'compass half-moon (single-hand pivot)',
    note: 'The single-hand variant: only one hand pivots on the ground while the kicking leg sweeps the full half-moon arc. More combative, more exposed, and more demanding of axis control than the two-handed version. Often linked back through oral tradition to rabo de arraia ("stingray\'s tail") and ultimately to the engolo inversion vocabulary.',
  },
};

function assertMovementMetaComplete() {
  const missing = [];
  for (const { label } of README_RENDER_ROWS) {
    if (!MOVEMENT_META[label]) missing.push(label);
  }
  for (const { label } of SOUTHPAW_RENDER_ROWS) {
    if (!MOVEMENT_META[label]) missing.push(label);
  }
  for (const label of README_TODO_ROWS) {
    if (!MOVEMENT_META[label]) missing.push(label);
  }
  const unique = [...new Set(missing)];
  if (unique.length > 0) {
    throw new Error(
      `MOVEMENT_META missing translation/note for:\n  - ${unique.join('\n  - ')}\n` +
      `Every README glossary row must have a translation + cultural note. ` +
      `See specs/agents/authoring-new-movement.md (Done Checklist).`,
    );
  }
}

function renderGlossaryNotes(movementById, poseAtoms) {
  const rowsById = new Map(README_RENDER_ROWS.map((row) => [row.id, row]));
  const poseById = new Map(poseAtoms.map((pose) => [pose.id, pose]));
  const variants = movementDefinitions.filter((recipe) => recipe.type === 'variant' && movementById.has(recipe.id));
  const isFamily = (id, family) => movementById.get(id)?.description?.family === family;
  const martelos = README_RENDER_ROWS.filter(({ id }) => isFamily(id, 'martelo'));
  const chapas = variants.filter(({ id, variant_of }) =>
    isFamily(id, 'chapa') && isFamily(variant_of, 'martelo') && rowsById.has(variant_of));
  const renderedChapas = chapas.filter(({ id }) => rowsById.has(id)).map(({ id, variant_of }) => {
    const label = rowsById.get(variant_of).label.replace(/^Martelo - /, '').replace(' - ', ', ');
    return `[${label}](output-movements/${id}/test-runs/cli-strip/${id}-front-strip.svg)`;
  });
  const plannedChapas = martelos.length - new Set(chapas.map(({ variant_of }) => variant_of)).size;
  const chapaNote = [
    'Chapa and Martelo both use either the front or back leg and land in paralela or with the kicking leg back.',
    `Martelo shows all ${martelos.length} combinations.`,
    renderedChapas.length ? `Chapa shows ${renderedChapas.join(' and ')} using the matching Martelo checkpoints.` : '',
    plannedChapas > 0 ? `${plannedChapas} Chapa combinations are planned.` : '',
  ].filter(Boolean).join(' ');

  const variantsByBase = new Map();
  for (const { id, variant_of } of variants) {
    if (isFamily(id, 'chapa') || !rowsById.has(id) || !rowsById.has(variant_of)) continue;
    const base = rowsById.get(variant_of).label;
    const names = variantsByBase.get(base) ?? [];
    names.push(rowsById.get(id).label);
    variantsByBase.set(base, names);
  }
  const related = [...variantsByBase].map(([base, names]) => `${base} → ${names.join(', ')}`);
  const switching = README_RENDER_ROWS.filter(({ id }) => {
    const { entry, exit } = movementById.get(id).pose_interface;
    const entrySide = poseById.get(entry)?.stance.ginga_side;
    const exitSide = poseById.get(exit)?.stance.ginga_side;
    return entrySide && exitSide && entrySide !== exitSide;
  }).map(({ label }) => label);
  const cliOnly = [...movementById.values()].filter(({ id, mirror_of }) => !mirror_of && !rowsById.has(id))
    .map(({ id, name }) => `${name} (\`${id}\`)`);

  const overview = [
    related.length ? `**Related strips.** ${related.join('. ')}.` : '',
    switching.length ? `**Finish on the opposite Ginga side.** ${switching.join(', ')}.` : '',
    cliOnly.length ? `**Available via the CLI.** ${cliOnly.join(', ')}.` : '',
  ].filter(Boolean).map((note) => `- ${note}`).join('\n');
  return { overview, chapaNote };
}

async function main() {
  assertMovementMetaComplete();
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
  // Match table rows and extract the label (first cell) plus any
  // `output-movements/<id>/` reference anywhere later in the row. We do not
  // assume a fixed column count — the glossary tables now have a Meaning
  // column between the label and the render, and this should keep working
  // if columns are added or reordered.
  const rowRegex = /^\|\s*([^|]+?)\s*\|(.*)$/gm;
  let match;
  while ((match = rowRegex.exec(readme)) !== null) {
    const label = match[1].trim();
    const rest = match[2];
    if (label === 'Movement') continue; // skip header
    if (label === '---') continue; // skip separator
    const idMatch = /output-movements\/([^/]+)\//.exec(rest);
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
  const todoRows = README_TODO_ROWS.map((label) => `| ${label} | Planned |`);
  const orthodoxRows = [...renderedRows, ...todoRows].join('\n');

  const southpawHeader = '\n\nSouthpaw stance (LFB)- read right to left:\n\n| Movement | Render |\n| --- | --- |';
  const southpawRows = SOUTHPAW_RENDER_ROWS.map(({ outId, label, alt }) => {
    const stripPath = `output-movements/${outId}/test-runs/cli-strip/${outId}-front-strip.svg`;
    return `| ${label} | <img src="${stripPath}" alt="${alt}"> |`;
  }).join('\n');

  // Cultural Notes subsection — one paragraph per movement, in orthodox
  // row order (rendered rows first, then TODO rows). Southpaw rows are the
  // same movements mirrored, so we don't duplicate their notes.
  const notesPreamble = [
    '',
    '',
    '### Cultural Notes',
    '',
    'Brief capoeira-cultural and historical context for each movement above. ' +
      'When a new movement is added to the glossary, a translation and ' +
      'cultural note must be added to `MOVEMENT_META` in ' +
      '`scripts/render-readme.mjs` — the renderer enforces this at build time.',
    '',
    '',
  ].join('\n');
  const notesOrder = [
    ...README_RENDER_ROWS.map((row) => row.label),
    ...README_TODO_ROWS,
  ];
  const { overview, chapaNote } = renderGlossaryNotes(movementById, universe.pose_atoms);
  const notesBody = notesOrder.map((label) => {
    const { translation, note } = MOVEMENT_META[label];
    return [`- **${label} — ${translation}.**`, note, label === 'Chapa' ? chapaNote : ''].filter(Boolean).join(' ');
  }).join('\n');

  const newGlossary = `${startMarker}\n\n${overview}${tableHeader}\n${orthodoxRows}${southpawHeader}\n${southpawRows}${notesPreamble}${notesBody}\n\n`;
  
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
