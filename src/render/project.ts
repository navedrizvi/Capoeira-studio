import type { CanonicalPose, CanonicalPoseId, JointName, PoseRole, Vec2 } from '../domain/types.js';
import { MIN_PROJECTION_SPAN, PROJECTION_PADDING_RATIO } from '../domain/numeric.js';

export type ProjectedPose = {
  id: CanonicalPoseId;
  label: string;
  role: PoseRole;
  markers: CanonicalPose['markers'];
  joints: Record<JointName, Vec2>;
  body: CanonicalPose['body'];
};

export type ProjectionBox = {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
};

export function computeProjectionBox(poses: CanonicalPose[]): ProjectionBox {
  if (poses.length === 0) {
    throw new Error('Cannot compute projection box for zero poses');
  }

  let minX = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;

  for (const pose of poses) {
    for (const joint of Object.values(pose.joints)) {
      minX = Math.min(minX, joint.x);
      maxX = Math.max(maxX, joint.x);
      minY = Math.min(minY, joint.y);
      maxY = Math.max(maxY, joint.y);
    }
  }

  const width = Math.max(maxX - minX, MIN_PROJECTION_SPAN);
  const height = Math.max(maxY - minY, MIN_PROJECTION_SPAN);
  const padX = width * PROJECTION_PADDING_RATIO;
  const padY = height * PROJECTION_PADDING_RATIO;

  return {
    minX: minX - padX,
    maxX: maxX + padX,
    minY: minY - padY,
    maxY: maxY + padY,
  };
}

export function projectPose(pose: CanonicalPose, box: ProjectionBox): ProjectedPose {
  const width = box.maxX - box.minX;
  const height = box.maxY - box.minY;
  if (width <= 0 || height <= 0) {
    throw new Error('Projection box must have positive width and height');
  }

  const joints = Object.fromEntries(
    Object.entries(pose.joints).map(([jointName, joint]) => {
      const x = (joint.x - box.minX) / width;
      const y = 1 - (joint.y - box.minY) / height;
      return [jointName, { x: clamp01(x), y: clamp01(y) }];
    }),
  ) as ProjectedPose['joints'];

  return {
    id: pose.id,
    label: pose.label,
    role: pose.role,
    markers: pose.markers,
    joints,
    body: pose.body,
  };
}

function clamp01(value: number): number {
  if (value < 0) return 0;
  if (value > 1) return 1;
  return value;
}
