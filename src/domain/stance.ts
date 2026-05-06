import type { GingaSide, Stance } from './types.js';

export function sameStance(a: Stance, b: Stance): boolean {
  return a.id === b.id && a.ginga_side === b.ginga_side;
}

export function oppositeGingaSide(a: Stance, b: Stance): boolean {
  return Boolean(a.ginga_side && b.ginga_side && a.ginga_side !== b.ginga_side);
}

export function formatStance(stance: Stance): string {
  return stance.ginga_side ? `${stance.id}:${stance.ginga_side}` : stance.id;
}

export function flipGingaSide(side?: GingaSide): GingaSide | undefined {
  if (side === 'left_back') return 'right_back';
  if (side === 'right_back') return 'left_back';
  return side;
}
