import type { Transition } from '../../domain/types.js';
import type { MovementRecipe } from '../types.js';

export function compileTransitions(recipe: MovementRecipe): Transition[] {
  return recipe.sequence.slice(0, -1).map((from, index) => {
    const to = recipe.sequence[index + 1];
    const metadata = to.transition;
    return {
      id: metadata?.id ?? `${recipe.id}_t${index + 1}`,
      from: from.pose,
      to: to.pose,
      description: metadata?.description,
      momentum: metadata?.momentum,
      rhythm_count: metadata?.rhythm_count ?? index + 1,
    };
  });
}
