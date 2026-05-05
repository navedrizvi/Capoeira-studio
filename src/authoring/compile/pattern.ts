import type {
  CanonicalPoseId,
  GingaSide,
  MovementId,
  MovementPattern,
  MovementPatternStep,
} from '../../domain/types.js';
import type {
  AuthoredPoseAtom,
  MovementCheckpoint,
  MovementRecipe,
  PatternStepDefaults,
  PatternStepInput,
} from '../types.js';

export function compilePattern(
  recipe: MovementRecipe,
  rawPoseById: ReadonlyMap<CanonicalPoseId, AuthoredPoseAtom>,
): MovementPattern {
  const authoredSteps = recipe.pattern_steps;
  const steps = authoredSteps
    ? authoredSteps.map((step, index) => finalizePatternStep(step, {
        id: `${recipe.id}-p${index + 1}`,
        label: step.label ?? `Step ${index + 1}`,
      }))
    : recipe.sequence.flatMap((checkpoint, index) => {
        const step = patternStepFromCheckpoint(recipe, checkpoint, index, rawPoseById);
        return step ? [step] : [];
      });

  return {
    owner_aliases: recipe.aliases ?? [],
    start_end_parity: recipe.start_end_parity,
    steps,
    notes: recipe.pattern_notes,
  };
}

function patternStepFromCheckpoint(
  recipe: MovementRecipe,
  checkpoint: MovementCheckpoint,
  index: number,
  rawPoseById: ReadonlyMap<CanonicalPoseId, AuthoredPoseAtom>,
): MovementPatternStep | undefined {
  if (checkpoint.pattern === false) return undefined;

  const pose = rawPoseById.get(checkpoint.pose);
  const shouldInclude =
    checkpoint.pattern === true ||
    typeof checkpoint.pattern === 'object' ||
    checkpoint.movement_ref !== undefined ||
    checkpoint.canonical_pose_ref !== undefined;

  if (!shouldInclude) return undefined;

  const patternInput = typeof checkpoint.pattern === 'object' ? checkpoint.pattern : {};
  const ginga_side: GingaSide | undefined = patternInput.ginga_side ?? pose?.stance.ginga_side;
  const canonical_pose_ref: CanonicalPoseId | undefined = patternInput.canonical_pose_ref ?? checkpoint.canonical_pose_ref;
  const movement_ref: MovementId | undefined = patternInput.movement_ref ?? checkpoint.movement_ref;

  return finalizePatternStep(patternInput, {
    id: `${recipe.id}-p${index + 1}`,
    label: checkpoint.label ?? actionLabel(checkpoint.action),
    ginga_side,
    movement_ref,
    canonical_pose_ref: movement_ref || ginga_side ? canonical_pose_ref : canonical_pose_ref ?? checkpoint.pose,
  });
}

function finalizePatternStep(input: PatternStepInput, defaults: PatternStepDefaults): MovementPatternStep {
  return {
    id: input.id ?? defaults.id,
    label: input.label ?? defaults.label,
    ginga_side: input.ginga_side ?? defaults.ginga_side,
    front_limbs: input.front_limbs ?? [],
    back_limbs: input.back_limbs ?? [],
    movement_ref: input.movement_ref ?? defaults.movement_ref,
    canonical_pose_ref: input.canonical_pose_ref ?? defaults.canonical_pose_ref,
    notes: input.notes,
  };
}

function actionLabel(action: string): string {
  return action
    .split('_')
    .map((word) => word[0]?.toUpperCase() + word.slice(1))
    .join(' ');
}
