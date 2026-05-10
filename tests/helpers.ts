import { readFile } from 'node:fs/promises';
import { Option } from 'effect';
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

export function expectPresent<T>(value: T | null | undefined, message = 'expected value to be present'): NonNullable<T> {
  return Option.getOrThrowWith(Option.fromNullable(value), () => new Error(message));
}
