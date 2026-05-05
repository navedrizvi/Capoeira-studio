import type { Transition } from '../../domain/types.js';
import type { MovementRecipe } from '../types.js';

export function compileTransitions(recipe: MovementRecipe): Transition[] {
  const transitions: Transition[] = [];
  for (let index = 0; index < recipe.sequence.length - 1; index += 1) {
    const from = recipe.sequence[index];
    const to = recipe.sequence[index + 1];
    const metadata = to.transition;
    transitions.push({
      id: metadata?.id ?? `${recipe.id}_t${index + 1}`,
      from: from.pose,
      to: to.pose,
      description: metadata?.description,
      momentum: metadata?.momentum,
      rhythm_count: metadata?.rhythm_count ?? index + 1,
    });
  }
  return transitions;
}
