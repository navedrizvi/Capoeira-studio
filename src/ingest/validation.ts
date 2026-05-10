import type { Vec3 } from '../domain/types.js';

export class IngestValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'IngestValidationError';
  }
}

export function fail(path: string, message: string): never {
  throw new IngestValidationError(`${path} ${message}`);
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function readRecord(value: unknown, path: string): Record<string, unknown> {
  if (!isRecord(value)) fail(path, 'must be an object');
  return value;
}

export function readString(record: Record<string, unknown>, key: string, path: string): string {
  const value = record[key];
  if (typeof value !== 'string' || value.length === 0) {
    fail(`${path}.${key}`, 'must be a non-empty string');
  }
  return value;
}

export function readOptionalString(record: Record<string, unknown>, key: string, path: string): string | undefined {
  const value = record[key];
  if (value === undefined) return undefined;
  if (typeof value !== 'string') fail(`${path}.${key}`, 'must be a string when present');
  return value;
}

export function readStringArray(record: Record<string, unknown>, key: string, path: string): string[] {
  const value = record[key];
  if (!Array.isArray(value)) fail(`${path}.${key}`, 'must be an array');
  return value.map((item, index) => {
    if (typeof item !== 'string' || item.length === 0) {
      fail(`${path}.${key}[${index}]`, 'must be a non-empty string');
    }
    return item;
  });
}

export function readEnum<T extends string>(value: unknown, allowed: readonly T[], path: string): T {
  if (typeof value !== 'string' || !allowed.includes(value as T)) {
    fail(path, `must be one of ${allowed.join(', ')}`);
  }
  return value as T;
}

export function readFiniteNumber(record: Record<string, unknown>, key: string, path: string): number {
  const value = record[key];
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    fail(`${path}.${key}`, 'must be a finite number');
  }
  return value;
}

export function parseVec3(value: unknown, path: string): Vec3 {
  const record = readRecord(value, path);
  return {
    x: readFiniteNumber(record, 'x', path),
    y: readFiniteNumber(record, 'y', path),
    z: readFiniteNumber(record, 'z', path),
  };
}
