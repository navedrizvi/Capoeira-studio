// Browser-safe domain re-exports.
// Anything exported from this file MUST NOT import from `node:*`.
// The `node:fs/promises` reads happen in src/cli.ts and tests/helpers.ts only.
export {
  parseCapoeiraUniverseJson,
  parseCapoeiraUniverseJsonResult,
  parseMovementJson,
  parseMovementJsonResult,
  resolveMovement,
} from './schema.js';
export { resolveSequencia } from './sequencia.js';
export { formatStance, sameStance } from './stance.js';
export { mirrorDirection, mirrorMotion, mirrorPose } from './mirror.js';
export type {
  CanonicalPose,
  CanonicalPoseId,
  CapoeiraUniverse,
  Movement,
  MovementAction,
  MovementCheckpointAnnotation,
  MovementDescription,
  MovementId,
  PoseInterface,
  ResolvedMovement,
  ResolvedSequencia,
  Sequencia,
  Stance,
  StanceId,
  Transition,
} from './types.js';
export type { DomainResult } from './schema.js';
