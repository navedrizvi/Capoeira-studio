import type { MirrorMovementRecipe, MovementRecipe } from './types.js';

export function defineMovement(recipe: Omit<MovementRecipe, 'type'>): MovementRecipe {
  return { type: 'movement', ...recipe };
}

export function defineMirrorMovement(recipe: Omit<MirrorMovementRecipe, 'type'>): MirrorMovementRecipe {
  return { type: 'mirror', ...recipe };
}
