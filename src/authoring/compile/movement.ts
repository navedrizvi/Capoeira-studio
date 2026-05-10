import type {
  CanonicalPoseId,
  Movement,
  MovementCheckpointAnnotation,
  PoseInterface,
  Stance,
} from '../../domain/types.js';
import type {
  MirrorMovementRecipe,
  MovementCheckpoint,
  MovementRecipe,
  VariantMovementRecipe,
} from '../types.js';
import { Option } from 'effect';
import { defaultOutgoingMotionForStance } from '../../domain/stance_defaults.js';
import { compileTransitions } from './transitions.js';
import { deriveWeightTrajectory } from '../../domain/weight_trajectory.js';
import { mirrorDirection } from '../../domain/mirror.js';
import * as NonEmpty from '../../fp/nonEmpty.js';
import { optionalPropertyFromUndefined } from '../../fp/optional.js';

export function compileMovementRecipe(
  recipe: MovementRecipe,
  stanceByPoseId?: ReadonlyMap<CanonicalPoseId, Stance>,
  suppressByPoseId?: ReadonlyMap<CanonicalPoseId, boolean>,
): Movement {
  const poseOrder = recipe.sequence.map((checkpoint) => checkpoint.pose);
  const pose_interface = poseInterfaceFromOrder(poseOrder);
  const inverse = recipe.kind === 'reversible_pose_function'
    ? {
        id: `${recipe.id}_inverse`,
        pose_interface: poseInterfaceFromOrder([...poseOrder].reverse()),
      }
    : undefined;

  const transitions = compileTransitions(recipe, stanceByPoseId);
  return {
    id: recipe.id,
    name: recipe.name,
    kind: recipe.kind,
    parameters: recipe.parameters,
    pose_interface,
    ...optionalPropertyFromUndefined('inverse', inverse),
    rhythm_contract: recipe.rhythm_contract,
    lineage_dialect: recipe.lineage_dialect,
    transitions,
    checkpoint_annotations: compileCheckpointAnnotations(recipe, suppressByPoseId, stanceByPoseId),
    ...optionalPropertyFromUndefined('description', recipe.description),
    weight_trajectory: deriveWeightTrajectory(transitions),
  };
}

export function compileMirrorMovement(
  recipe: MirrorMovementRecipe,
  compiledById: ReadonlyMap<string, Movement>,
): Movement {
  const source = compiledById.get(recipe.mirror_of);
  if (!source) {
    throw new Error(`Mirror movement ${recipe.id} references missing source movement ${recipe.mirror_of}`);
  }
  const sourceOrder = [source.pose_interface.entry, ...source.pose_interface.through, source.pose_interface.exit];
  const mirroredOrder = sourceOrder.map((poseId) => `${poseId}_MIRROR`);

  return {
    id: recipe.id,
    name: recipe.name,
    kind: source.kind,
    parameters: {
      ...source.parameters,
      direction: mirrorDirection(source.parameters.direction),
    },
    pose_interface: poseInterfaceFromOrder(mirroredOrder),
    mirror_of: recipe.mirror_of,
    rhythm_contract: source.rhythm_contract,
    lineage_dialect: source.lineage_dialect,
  };
}

function poseInterfaceFromOrder(poseOrder: CanonicalPoseId[]): PoseInterface {
  if (poseOrder.length < 2) {
    throw new Error('A movement sequence must include at least entry and exit checkpoints');
  }
  const nonEmptyPoseOrder = NonEmpty.getOrThrowWith(
    poseOrder,
    () => new Error('A movement sequence must include an entry checkpoint'),
  );
  return {
    entry: NonEmpty.head(nonEmptyPoseOrder),
    through: poseOrder.slice(1, -1),
    exit: NonEmpty.last(nonEmptyPoseOrder),
  };
}

function compileCheckpointAnnotations(
  recipe: MovementRecipe,
  suppressByPoseId?: ReadonlyMap<CanonicalPoseId, boolean>,
  stanceByPoseId?: ReadonlyMap<CanonicalPoseId, Stance>,
): MovementCheckpointAnnotation[] {
  const lastIndex = recipe.sequence.length - 1;
  return recipe.sequence.map((checkpoint, index) => {
    const required = checkpoint.required ?? true;
    const markers = [...(checkpoint.markers ?? [])];
    const isExit = index === lastIndex;
    // For the exit panel there is no outgoing transition, so derive display_motion from:
    // 1. explicit display_motion on the checkpoint
    // 2. explicit final_motion on the checkpoint
    // 3. the incoming transition's motion (transition on this checkpoint = arriving motion)
    // 4. stance default
    const incomingMotion = isExit ? checkpoint.transition?.motion : undefined;
    const stanceDefault = isExit && stanceByPoseId
      ? Option.getOrUndefined(defaultOutgoingMotionForStance(stanceByPoseId.get(checkpoint.pose)))
      : undefined;
    const displayMotion = checkpoint.display_motion !== undefined
      ? checkpoint.display_motion
      : suppressByPoseId?.get(checkpoint.pose) ? 'suppress' : (checkpoint.final_motion ?? incomingMotion ?? stanceDefault);
    if (!required) {
      markers.push({
        kind: 'optional',
        label: 'optional',
        ...optionalPropertyFromUndefined('notes', checkpoint.optional_reason),
      });
    }
    return {
      ordinal: index + 1,
      pose: checkpoint.pose,
      action: checkpoint.action,
      required,
      markers,
      ...optionalPropertyFromUndefined('movement_ref', checkpoint.movement_ref),
      ...optionalPropertyFromUndefined('label', checkpoint.label),
      ...optionalPropertyFromUndefined('display_motion', displayMotion),
    };
  });
}

export function compileVariantMovement(
  recipe: VariantMovementRecipe,
  compiledById: ReadonlyMap<string, Movement>,
  baseRecipes: ReadonlyMap<string, MovementRecipe>,
  stanceByPoseId?: ReadonlyMap<CanonicalPoseId, Stance>,
  suppressByPoseId?: ReadonlyMap<CanonicalPoseId, boolean>,
): Movement {
  const baseMovement = compiledById.get(recipe.variant_of);
  if (!baseMovement) {
    throw new Error(`Variant movement ${recipe.id} references missing base movement ${recipe.variant_of}`);
  }
  const baseRecipe = baseRecipes.get(recipe.variant_of);
  if (!baseRecipe) {
    throw new Error(`Variant movement ${recipe.id} references missing base recipe ${recipe.variant_of}`);
  }

  // Merge replacements with the base sequence: the override is a *patch*
  // over the base checkpoint, so fields the variant does not mention
  // (including `transition.motion`) inherit from the base. This keeps the
  // derivation principle: author once on the base; variants only declare
  // what's different.
  const replacements = new Map(recipe.replace.map((r) => [r.ordinal, r.checkpoint]));
  const sequence = baseRecipe.sequence.map((cp, i) => {
    const override = replacements.get(i + 1);
    return override ? mergeCheckpoint(cp, override) : cp;
  });
  const description = recipe.description ?? baseRecipe.description;

  // Compile as if it were a full recipe with the merged sequence
  const merged: MovementRecipe = {
    type: 'movement',
    id: recipe.id,
    name: recipe.name,
    kind: baseRecipe.kind,
    parameters: baseRecipe.parameters,
    rhythm_contract: baseRecipe.rhythm_contract,
    lineage_dialect: baseRecipe.lineage_dialect,
    start_end_parity: baseRecipe.start_end_parity,
    sequence,
    ...optionalPropertyFromUndefined('aliases', recipe.aliases),
    ...optionalPropertyFromUndefined('description', description),
  };

  return compileMovementRecipe(merged, stanceByPoseId, suppressByPoseId);
}

function mergeCheckpoint(base: MovementCheckpoint, override: MovementCheckpoint): MovementCheckpoint {
  const mergedTransition = override.transition === undefined
    ? base.transition
    : { ...base.transition, ...override.transition };
  const { transition: _baseTransition, ...baseFields } = base;
  const { transition: _overrideTransition, ...overrideFields } = override;
  return {
    ...baseFields,
    ...overrideFields,
    ...optionalPropertyFromUndefined('transition', mergedTransition),
  };
}
