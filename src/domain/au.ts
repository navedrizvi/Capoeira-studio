import type { CanonicalPose, CanonicalPoseId, Movement } from './types.js';

export const AU_CANONICAL_ORDER = ['CP1', 'CP2', 'CP3', 'CP4', 'CP1_STEP_EXIT'] as const satisfies readonly CanonicalPoseId[];

export function getAuPose(movement: Movement, id: CanonicalPoseId): CanonicalPose {
  const pose = movement.canonical_poses.find((candidate) => candidate.id === id);
  if (!pose) {
    throw new Error(`Missing Au canonical pose: ${id}`);
  }
  return pose;
}
