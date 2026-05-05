// Browser-safe domain re-exports.
// Anything exported from this file MUST NOT import from `node:*`.
// The `node:fs/promises` reads happen in src/cli.ts and tests/helpers.ts only.
export { parseCapoeiraUniverseJson, resolveMovement, parseMovementJson } from './schema.js';
export { resolveSequencia } from './sequencia.js';
export { mirrorPose } from './mirror.js';
export type {
  CanonicalPose,
  CanonicalPoseId,
  CapoeiraUniverse,
  Movement,
  MovementAction,
  MovementCheckpointAnnotation,
  MovementId,
  MovementPattern,
  PoseInterface,
  ResolvedMovement,
  ResolvedSequencia,
  Sequencia,
  Stance,
  StanceId,
  Transition,
} from './types.js';
