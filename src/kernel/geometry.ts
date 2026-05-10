export { mirrorMotion, mirrorPose } from '../domain/mirror.js';
export { deriveWeightTrajectory } from '../domain/weight_trajectory.js';
export {
  GINGA_BASE_WIDTH_RATIO,
  GROUND_CONTACT_Y_TOLERANCE,
  MIN_PROJECTION_SPAN,
  PROJECTION_PADDING_RATIO,
  SVG_ROUND_DECIMALS,
  roundToDecimals,
  roundToSvgPrecision,
} from '../domain/numeric.js';
export { computeProjectionBox, projectPose } from '../domain/projection.js';
export type { ProjectedPose, ProjectionBox } from '../domain/projection.js';
