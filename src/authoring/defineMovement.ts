import type { MirrorMovementRecipe, MovementCheckpoint, MovementRecipe, VariantMovementRecipe } from './types.js';

export function defineMovement(recipe: Omit<MovementRecipe, 'type'>): MovementRecipe {
  return { type: 'movement', ...recipe };
}

export function defineMirrorMovement(recipe: Omit<MirrorMovementRecipe, 'type'>): MirrorMovementRecipe {
  return { type: 'mirror', ...recipe };
}

export function defineVariantMovement(recipe: Omit<VariantMovementRecipe, 'type'>): VariantMovementRecipe {
  return { type: 'variant', ...recipe };
}

/**
 * Define a movement that's wrapped in the standard ginga frame.
 *
 * Every non-cyclic movement enters from `GINGA_RLB` (base_entry) and exits to
 * `GINGA_RLB` (same parity) or `GINGA_LLB` (opposite parity) via `base_exit`.
 * This helper injects those two boundary checkpoints so recipes only author
 * the middle. Any fields the exit checkpoint needs (transition, final_motion,
 * etc.) are passed via `exit`.
 */
export function defineMovementOverGinga(
  recipe:
    & Omit<MovementRecipe, 'type' | 'sequence'>
    & { middle: MovementCheckpoint[]; exit?: Omit<MovementCheckpoint, 'pose' | 'action'> },
): MovementRecipe {
  const { middle, exit, ...rest } = recipe;
  const exitPose = rest.start_end_parity === 'opposite' ? 'GINGA_LLB' : 'GINGA_RLB';
  const exitCheckpoint: MovementCheckpoint = {
    pose: exitPose,
    action: 'base_exit',
    ...(exit ?? {}),
  };
  return {
    type: 'movement',
    ...rest,
    sequence: [
      { pose: 'GINGA_RLB', action: 'base_entry' },
      ...middle,
      exitCheckpoint,
    ],
  };
}
