import type { CanonicalPose, CanonicalPoseId, Movement, ResolvedMovement } from './types.js';

export const AU_CANONICAL_ORDER = ['GINGA_RLB', 'AU_CP2', 'AU_CP3', 'AU_CP4', 'AU_CP5', 'AU_CP6', 'GINGA_RLB'] as const satisfies readonly CanonicalPoseId[];

export function movementPoseOrder(movement: Movement): CanonicalPoseId[] {
  return [
    movement.pose_interface.entry,
    ...movement.pose_interface.through,
    movement.pose_interface.exit,
  ];
}

export function getAuPose(movement: ResolvedMovement, id: CanonicalPoseId): CanonicalPose {
  const pose = new Map(movement.pose_atoms.map((candidate) => [candidate.id, candidate])).get(id);
  if (!pose) {
    throw new Error(`Missing Au pose atom: ${id}`);
  }
  return pose;
}
