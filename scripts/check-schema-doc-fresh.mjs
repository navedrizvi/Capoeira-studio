#!/usr/bin/env node
/**
 * Freshness check for specs/schema.md.
 * Regenerates the doc into a temp buffer and compares to the committed file.
 * Fails CI if stale.
 */
import { execFileSync } from 'node:child_process';
import { readFile, writeFile, unlink } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import os from 'node:os';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SCHEMA_DOC = path.join(ROOT, 'specs/schema.md');
const TMP = path.join(os.tmpdir(), `schema-doc-check-${Date.now()}.md`);

// Regenerate into a temp file by temporarily redirecting the output path
// We do this by running emit-schema-doc.mjs and capturing the result,
// then comparing to the committed file.

// Run emit-schema-doc to regenerate in place
execFileSync(process.execPath, ['scripts/emit-schema-doc.mjs'], { stdio: 'inherit', cwd: ROOT });

// Read the freshly generated file
const fresh = await readFile(SCHEMA_DOC, 'utf8');

// Strip the "Last generated: YYYY-MM-DD" line for comparison (date changes daily)
const normalize = (s) => s.replace(/^> Last generated: .+$/m, '> Last generated: <date>');

// We need to compare against what was committed before regeneration.
// Since we already regenerated in place, check git for the committed version.
let committed;
try {
  const { execFileSync: exec } = await import('node:child_process');
  committed = exec('git', ['show', 'HEAD:specs/schema.md'], { cwd: ROOT }).toString('utf8');
} catch {
  // Not in git or file is new — just check the file exists and is non-empty
  if (!existsSync(SCHEMA_DOC) || fresh.length < 100) {
    console.error('specs/schema.md is missing or empty. Run: npm run docs:schema');
    process.exitCode = 1;
  } else {
    console.log('specs/schema.md is present (no git baseline to compare).');
  }
  process.exit(process.exitCode ?? 0);
}

if (normalize(fresh) !== normalize(committed)) {
  console.error('specs/schema.md is stale. Run: npm run docs:schema and commit the result.');
  process.exitCode = 1;
} else {
  console.log('specs/schema.md is fresh.');
}
