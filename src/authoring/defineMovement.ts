import type { MirrorMovementRecipe, MovementRecipe, VariantMovementRecipe } from './types.js';

export function defineMovement(recipe: Omit<MovementRecipe, 'type'>): MovementRecipe {
  return { type: 'movement', ...recipe };
}

export function defineMirrorMovement(recipe: Omit<MirrorMovementRecipe, 'type'>): MirrorMovementRecipe {
  return { type: 'mirror', ...recipe };
}

export function defineVariantMovement(recipe: Omit<VariantMovementRecipe, 'type'>): VariantMovementRecipe {
  return { type: 'variant', ...recipe };
}
