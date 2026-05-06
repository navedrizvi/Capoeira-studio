import type { CanonicalPoseId, Stance, Transition } from '../../domain/types.js';
import { defaultOutgoingMotionForStance } from '../../domain/stance_defaults.js';
import type { MovementRecipe } from '../types.js';

export function compileTransitions(
  recipe: MovementRecipe,
  stanceByPoseId?: ReadonlyMap<CanonicalPoseId, Stance>,
): Transition[] {
  // IMPORTANT: `to.transition` (the DESTINATION checkpoint's transition field)
  // is stored at `transitions[index]` where index is the SOURCE panel.
  // The renderer draws transitions[i] on panel[i]. So an arrow authored on
  // checkpoint N renders on panel N-1. To show an arrow on CP3, author it on CP4.
  return recipe.sequence.slice(0, -1).map((from, index) => {
    const to = recipe.sequence[index + 1];
    const metadata = to.transition;
    const authoredMotion = metadata?.motion;
    const stanceDefault = stanceByPoseId
      ? defaultOutgoingMotionForStance(stanceByPoseId.get(from.pose))
      : undefined;
    return {
      id: metadata?.id ?? `${recipe.id}_t${index + 1}`,
      from: from.pose,
      to: to.pose,
      description: metadata?.description,
      momentum: metadata?.momentum,
      rhythm_count: metadata?.rhythm_count ?? index + 1,
      motion: authoredMotion ?? stanceDefault,
    };
  });
}
