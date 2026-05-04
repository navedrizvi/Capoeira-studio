import { readFile } from 'node:fs/promises';
import { parseCapoeiraUniverseJson, parseMovementJson, resolveMovement } from '../src/domain/schema.js';

export async function loadAu() {
  return parseMovementJson(JSON.parse(await readFile('content/movements/universe.json', 'utf8')), 'au');
}

export async function loadUniverse() {
  return parseCapoeiraUniverseJson(JSON.parse(await readFile('content/movements/universe.json', 'utf8')));
}

export async function loadMovement(id: string) {
  return resolveMovement(await loadUniverse(), id);
}
