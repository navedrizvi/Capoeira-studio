// Browser-safe domain re-exports.
// Anything exported from this file MUST NOT import from `node:*`.
// The `node:fs/promises` reads happen in src/cli.ts and tests/helpers.ts only.
export {
  parseCapoeiraUniverseJson,
  parseCapoeiraUniverseJsonResult,
  parseRawCapoeiraUniverseJson,
  parseMovementJson,
  parseMovementJsonResult,
  resolveMovement,
} from './schema.js';
export { resolveSequencia } from './sequencia.js';
export { formatStance, sameStance } from './stance.js';
export { mirrorDirection, mirrorMotion, mirrorPose } from './mirror.js';
export { computeProjectionBox, projectPose } from './projection.js';
export { CANONICAL_SKELETON, WORLD_FRAME } from './types.js';
export type {
  CanonicalPose,
  CanonicalPoseId,
  CapoeiraUniverse,
  Movement,
  MovementAction,
  MovementCheckpointAnnotation,
  MovementDescription,
  MovementId,
  MovementPoseOrder,
  NonEmptyMovementRefs,
  PoseProvenance,
  PoseInterface,
  ResolvedMovement,
  ResolvedSequencia,
  Sequencia,
  Stance,
  StanceId,
  Transition,
} from './types.js';
export type { DomainError, DomainResult } from './schema.js';
export type { RawCapoeiraUniverseJson } from './raw.js';
export type { ProjectedPose, ProjectionBox } from './projection.js';
