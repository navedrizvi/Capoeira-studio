import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';

const WATCHED_PATHS = ['README.md', 'output-movements'];

async function main() {
  const before = await snapshotWatchedFiles();
  execFileSync(process.execPath, ['scripts/render-readme.mjs'], { stdio: 'inherit' });
  const after = await snapshotWatchedFiles();
  const changed = diffSnapshots(before, after);

  if (changed.length > 0) {
    console.error('README artifacts were stale. Review the regenerated files:');
    for (const file of changed) {
      console.error(`- ${file}`);
    }
    process.exitCode = 1;
    return;
  }

  console.log('README artifacts are fresh.');
}

async function snapshotWatchedFiles() {
  const entries = new Map();
  for (const watchedPath of WATCHED_PATHS) {
    await snapshotPath(watchedPath, entries);
  }
  return entries;
}

async function snapshotPath(filePath, entries) {
  if (!fs.existsSync(filePath)) return;
  const stats = fs.statSync(filePath);
  if (stats.isDirectory()) {
    const children = (await readdir(filePath)).sort();
    for (const child of children) {
      await snapshotPath(path.join(filePath, child), entries);
    }
    return;
  }
  if (stats.isFile()) {
    entries.set(filePath, await readFile(filePath));
  }
}

function diffSnapshots(before, after) {
  const paths = new Set([...before.keys(), ...after.keys()]);
  return [...paths].filter((filePath) => {
    const beforeContent = before.get(filePath);
    const afterContent = after.get(filePath);
    if (!beforeContent || !afterContent) return true;
    return !beforeContent.equals(afterContent);
  }).sort();
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
