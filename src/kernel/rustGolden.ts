import { mirrorPose } from '../domain/mirror.js';
import { computeProjectionBox, projectPose, type ProjectedPose, type ProjectionBox } from '../domain/projection.js';
import type { CanonicalPose, CapoeiraUniverse } from '../domain/types.js';

export type RustGeometryGolden = {
  schema_version: 1;
  source: 'content/movements/universe.json';
  projection_box: ProjectionBox;
  projected_poses: ProjectedPose[];
  mirrored_poses: CanonicalPose[];
};

export function buildRustGeometryGolden(universe: CapoeiraUniverse): RustGeometryGolden {
  const projectionBox = computeProjectionBox(universe.pose_atoms);
  return toJsonBoundary({
    schema_version: 1,
    source: 'content/movements/universe.json',
    projection_box: projectionBox,
    projected_poses: universe.pose_atoms.map((pose) => projectPose(pose, projectionBox)),
    mirrored_poses: universe.pose_atoms.map(mirrorPose),
  });
}

function toJsonBoundary(golden: RustGeometryGolden): RustGeometryGolden {
  return JSON.parse(JSON.stringify(golden)) as RustGeometryGolden;
}
