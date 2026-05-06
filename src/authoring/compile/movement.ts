import type {
  CanonicalPoseId,
  Movement,
  MovementCheckpointAnnotation,
  MovementParameters,
  PoseInterface,
} from '../../domain/types.js';
import type {
  MirrorMovementRecipe,
  MovementRecipe,
  VariantMovementRecipe,
} from '../types.js';
import { compileTransitions } from './transitions.js';

export function compileMovementRecipe(
  recipe: MovementRecipe,
): Movement {
  const poseOrder = recipe.sequence.map((checkpoint) => checkpoint.pose);
  const pose_interface = poseInterfaceFromOrder(poseOrder);
  const inverse = recipe.kind === 'reversible_pose_function'
    ? {
        id: `${recipe.id}_inverse`,
        pose_interface: poseInterfaceFromOrder([...poseOrder].reverse()),
      }
    : undefined;

  return {
    id: recipe.id,
    name: recipe.name,
    kind: recipe.kind,
    parameters: recipe.parameters,
    pose_interface,
    inverse,
    rhythm_contract: recipe.rhythm_contract,
    lineage_dialect: recipe.lineage_dialect,
    transitions: compileTransitions(recipe),
    checkpoint_annotations: compileCheckpointAnnotations(recipe),
    description: recipe.description,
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
    };
  });
}

function mirrorDirection(direction: MovementParameters['direction']): MovementParameters['direction'] {
  if (direction === 'left_to_right') return 'right_to_left';
  if (direction === 'right_to_left') return 'left_to_right';
  return 'neutral';
}

export function compileVariantMovement(
  recipe: VariantMovementRecipe,
  compiledById: ReadonlyMap<string, Movement>,
  baseRecipes: ReadonlyMap<string, MovementRecipe>,
): Movement {
  const baseMovement = compiledById.get(recipe.variant_of);
  if (!baseMovement) {
    throw new Error(`Variant movement ${recipe.id} references missing base movement ${recipe.variant_of}`);
  }
  const baseRecipe = baseRecipes.get(recipe.variant_of);
  if (!baseRecipe) {
    throw new Error(`Variant movement ${recipe.id} references missing base recipe ${recipe.variant_of}`);
  }

  // Apply replacements to the base sequence
  const replacements = new Map(recipe.replace.map((r) => [r.ordinal, r.checkpoint]));
  const sequence = baseRecipe.sequence.map((cp, i) => replacements.get(i + 1) ?? cp);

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

  return compileMovementRecipe(merged);
}
