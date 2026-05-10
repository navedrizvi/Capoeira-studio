import { Array as Arr, Option } from 'effect';
import type { CanonicalPoseId, MotionAnnotation, Stance, Transition } from '../../domain/types.js';
import { defaultOutgoingMotionForStance } from '../../domain/stance_defaults.js';
import type { MovementRecipe } from '../types.js';
import { optionalProperty, optionalPropertyFromUndefined } from '../../fp/optional.js';

export function compileTransitions(
  recipe: MovementRecipe,
  stanceByPoseId?: ReadonlyMap<CanonicalPoseId, Stance>,
): Transition[] {
  // IMPORTANT: `to.transition` (the DESTINATION checkpoint's transition field)
  // is stored at `transitions[index]` where index is the SOURCE panel.
  // The renderer draws transitions[i] on panel[i]. So an arrow authored on
  // checkpoint N renders on panel N-1. To show an arrow on CP3, author it on CP4.
  return recipe.sequence.slice(0, -1).map((from, index) => {
    const to = Option.getOrThrowWith(
      Arr.get(recipe.sequence, index + 1),
      () => new Error(`${recipe.id}.sequence[${index + 1}] is missing while compiling transitions`),
    );
    const metadata = to.transition;
    const authoredMotion = metadata?.motion;
    const stanceDefault = stanceByPoseId
      ? defaultOutgoingMotionForStance(stanceByPoseId.get(from.pose))
      : Option.none<MotionAnnotation>();
    const motion = Option.orElse(Option.fromNullable(authoredMotion), () => stanceDefault);
    return {
      id: metadata?.id ?? `${recipe.id}_t${index + 1}`,
      from: from.pose,
      to: to.pose,
      ...optionalPropertyFromUndefined('description', metadata?.description),
      ...optionalPropertyFromUndefined('momentum', metadata?.momentum),
      rhythm_count: metadata?.rhythm_count ?? index + 1,
      ...optionalProperty('motion', motion),
    };
  });
}
