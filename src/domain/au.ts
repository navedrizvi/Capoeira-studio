import type { CanonicalPoseId, Movement, PoseAtom, ResolvedMovement } from './types.js';

export const AU_CANONICAL_ORDER = ['CP1', 'CP2', 'CP3', 'CP4', 'CP1_STEP_EXIT'] as const satisfies readonly CanonicalPoseId[];

export function movementPoseOrder(movement: Movement): CanonicalPoseId[] {
  return [
    movement.pose_interface.entry,
    ...movement.pose_interface.through,
    movement.pose_interface.exit,
  ];
}

export function getAuPose(movement: ResolvedMovement, id: CanonicalPoseId): PoseAtom {
  const pose = movement.pose_atoms.find((candidate) => candidate.id === id);
  if (!pose) {
    throw new Error(`Missing Au pose atom: ${id}`);
  }
  return pose;
}
