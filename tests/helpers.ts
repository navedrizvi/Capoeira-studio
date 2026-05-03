import { readFile } from 'node:fs/promises';
import { parseMovementJson } from '../src/domain/schema.js';

export async function loadAu() {
  return parseMovementJson(JSON.parse(await readFile('content/movements/universe.json', 'utf8')));
}
