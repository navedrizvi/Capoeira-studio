import { movementPoseOrder } from '../../domain/schema.js';
import type {
  CanonicalPoseId,
  Movement,
  MovementCheckpointAnnotation,
  MovementParameters,
  PoseInterface,
} from '../../domain/types.js';
import type {
  AuthoredPoseAtom,
  MirrorMovementRecipe,
  MovementRecipe,
} from '../types.js';
import { compilePattern } from './pattern.js';
import { compileTransitions } from './transitions.js';

export function compileMovementRecipe(
  recipe: MovementRecipe,
  rawPoseById: ReadonlyMap<CanonicalPoseId, AuthoredPoseAtom>,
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
    pattern: compilePattern(recipe, rawPoseById),
    checkpoint_annotations: compileCheckpointAnnotations(recipe),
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
  const sourceOrder = movementPoseOrder(source);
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
