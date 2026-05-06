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
import { compileTransitions } from './transitions.js';
import { deriveWeightTrajectory } from '../../domain/weight_trajectory.js';
import { mirrorDirection } from '../../domain/mirror.js';

export function compileMovementRecipe(
  recipe: MovementRecipe,
  stanceByPoseId?: ReadonlyMap<CanonicalPoseId, Stance>,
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
    inverse,
    rhythm_contract: recipe.rhythm_contract,
    lineage_dialect: recipe.lineage_dialect,
    transitions,
    checkpoint_annotations: compileCheckpointAnnotations(recipe),
    description: recipe.description,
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
  return {
    entry: poseOrder[0],
    through: poseOrder.slice(1, -1),
    exit: poseOrder[poseOrder.length - 1],
  };
}

function compileCheckpointAnnotations(recipe: MovementRecipe): MovementCheckpointAnnotation[] {
  return recipe.sequence.map((checkpoint, index) => {
    const required = checkpoint.required ?? true;
    const markers = [...(checkpoint.markers ?? [])];
    if (!required) {
      markers.push({
        kind: 'optional',
        label: 'optional',
        notes: checkpoint.optional_reason,
      });
    }
    return {
      ordinal: index + 1,
      pose: checkpoint.pose,
      action: checkpoint.action,
      required,
      markers,
      movement_ref: checkpoint.movement_ref,
      label: checkpoint.label,
      display_motion: checkpoint.final_motion,
    };
  });
}

export function compileVariantMovement(
  recipe: VariantMovementRecipe,
  compiledById: ReadonlyMap<string, Movement>,
  baseRecipes: ReadonlyMap<string, MovementRecipe>,
  stanceByPoseId?: ReadonlyMap<CanonicalPoseId, Stance>,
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

  // Compile as if it were a full recipe with the merged sequence
  const merged: MovementRecipe = {
    type: 'movement',
    id: recipe.id,
    name: recipe.name,
    kind: baseRecipe.kind,
    parameters: baseRecipe.parameters,
    rhythm_contract: baseRecipe.rhythm_contract,
    lineage_dialect: baseRecipe.lineage_dialect,
    aliases: recipe.aliases,
    start_end_parity: baseRecipe.start_end_parity,
    sequence,
    description: recipe.description ?? baseRecipe.description,
  };

  return compileMovementRecipe(merged, stanceByPoseId);
}

function mergeCheckpoint(base: MovementCheckpoint, override: MovementCheckpoint): MovementCheckpoint {
  const mergedTransition = override.transition === undefined
    ? base.transition
    : { ...base.transition, ...override.transition };
  return {
    ...base,
    ...override,
    transition: mergedTransition,
  };
}
