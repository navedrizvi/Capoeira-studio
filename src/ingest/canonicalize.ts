import type { BodyPart, JointName, Vec3 } from '../domain/types.js';
import { BONE_CONNECTIONS, CANONICAL_SKELETON, JOINT_NAMES, WORLD_FRAME } from '../domain/types.js';
import type { LandmarkSample } from './types.js';
import { remapLandmarks33ToJoints } from './landmark-remap.js';

export type CanonicalizeOptions = {
  confidenceThreshold?: number;
  groundContacts?: readonly BodyPart[];
  isInverted?: boolean;
  preserveSourceProportions?: boolean;
};

export type CanonicalizedLandmarks = {
  joints: Record<JointName, Vec3>;
  confidence: Record<JointName, number>;
};

const SOURCE_PROPORTION_TORSO_TARGET = 0.5;

const CONTACT_TO_JOINT: Record<BodyPart, JointName> = {
  head: 'head',
  left_hand: 'left_wrist',
  right_hand: 'right_wrist',
  left_foot: 'left_ankle',
  right_foot: 'right_ankle',
  left_knee: 'left_knee',
  right_knee: 'right_knee',
  pelvis: 'pelvis',
};

export function canonicalizeLandmarks(
  sample: LandmarkSample,
  options: CanonicalizeOptions = {},
): CanonicalizedLandmarks {
  const remapped = remapLandmarks33ToJoints(sample);
  const rotated = alignTorsoToVertical(remapped.joints, options.isInverted);
  const normalized = options.preserveSourceProportions
    ? normalizeSourceProportions(rotated)
    : retargetBoneLengths(rotated);
  const grounded = floorAndCenter(normalized, options.groundContacts);
  const threshold = options.confidenceThreshold ?? 0.5;

  for (const jointName of JOINT_NAMES) {
    if (remapped.confidence[jointName] < threshold) {
      grounded[jointName] = { ...grounded[jointName], z: 0 };
    }
  }

  return {
    joints: grounded,
    confidence: remapped.confidence,
  };
}

function normalizeSourceProportions(joints: Record<JointName, Vec3>): Record<JointName, Vec3> {
  const torsoLength = distance(joints.neck, joints.pelvis);
  if (!Number.isFinite(torsoLength) || torsoLength < 1e-6) return cloneJoints(joints);

  const scale = SOURCE_PROPORTION_TORSO_TARGET / torsoLength;
  const pelvis = joints.pelvis;
  return Object.fromEntries(JOINT_NAMES.map((jointName) => {
    const joint = joints[jointName];
    return [jointName, {
      x: pelvis.x + (joint.x - pelvis.x) * scale,
      y: pelvis.y + (joint.y - pelvis.y) * scale,
      z: pelvis.z + (joint.z - pelvis.z) * scale,
    }];
  })) as Record<JointName, Vec3>;
}

function alignTorsoToVertical(joints: Record<JointName, Vec3>, isInverted?: boolean): Record<JointName, Vec3> {
  const pelvis = joints.pelvis;
  const neck = joints.neck;
  const dx = neck.x - pelvis.x;
  const dy = neck.y - pelvis.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 1e-6) return cloneJoints(joints);

  // Angle of the torso vector in image space.
  const theta = Math.atan2(dx, dy);

  // In image space (Y down), standing person has dy < 0 (theta near PI).
  // In world space (Y up), standing person should have dy > 0 (theta near 0).
  // So we normally rotate to point toward (0, -dist) in image space, which
  // becomes (0, dist) after the Y-flip.
  //
  // For inversions, we want to point toward (0, dist) in image space, which
  // becomes (0, -dist) after the Y-flip.
  const targetAngle = isInverted ? 0 : Math.PI;
  const rotation = targetAngle - theta;

  const cos = Math.cos(rotation);
  const sin = Math.sin(rotation);

  return Object.fromEntries(JOINT_NAMES.map((jointName) => {
    const joint = joints[jointName];
    const x = joint.x - pelvis.x;
    const y = joint.y - pelvis.y;
    // Apply rotation and integrate the Y-flip for world space.
    return [jointName, {
      x: pelvis.x + x * cos - y * sin,
      y: pelvis.y - (x * sin + y * cos),
      z: joint.z,
    }];
  })) as Record<JointName, Vec3>;
}

function retargetBoneLengths(joints: Record<JointName, Vec3>): Record<JointName, Vec3> {
  const torsoLength = Math.max(distance(joints.neck, joints.pelvis), 0.5);
  const out = cloneJoints(joints);

  place(out, 'pelvis', 'neck', torsoLength, joints);
  place(out, 'neck', 'head', torsoLength, joints);
  place(out, 'neck', 'left_shoulder', torsoLength, joints);
  place(out, 'left_shoulder', 'left_elbow', torsoLength, joints);
  place(out, 'left_elbow', 'left_wrist', torsoLength, joints);
  place(out, 'neck', 'right_shoulder', torsoLength, joints);
  place(out, 'right_shoulder', 'right_elbow', torsoLength, joints);
  place(out, 'right_elbow', 'right_wrist', torsoLength, joints);
  place(out, 'pelvis', 'left_hip', torsoLength, joints);
  place(out, 'left_hip', 'left_knee', torsoLength, joints);
  place(out, 'left_knee', 'left_ankle', torsoLength, joints);
  place(out, 'pelvis', 'right_hip', torsoLength, joints);
  place(out, 'right_hip', 'right_knee', torsoLength, joints);
  place(out, 'right_knee', 'right_ankle', torsoLength, joints);

  return out;
}

function place(
  out: Record<JointName, Vec3>,
  anchor: JointName,
  tip: JointName,
  torsoLength: number,
  source: Record<JointName, Vec3>,
): void {
  const anchorPoint = out[anchor];
  const sourceAnchor = source[anchor];
  const sourceTip = source[tip];
  const length = torsoLength * ratioFor(anchor, tip);
  const direction = unit({
    x: sourceTip.x - sourceAnchor.x,
    y: sourceTip.y - sourceAnchor.y,
    z: sourceTip.z - sourceAnchor.z,
  });
  out[tip] = {
    x: anchorPoint.x + direction.x * length,
    y: anchorPoint.y + direction.y * length,
    z: anchorPoint.z + direction.z * length,
  };
}

function ratioFor(a: JointName, b: JointName): number {
  const forward = `${a}:${b}` as keyof typeof CANONICAL_SKELETON;
  const reverse = `${b}:${a}` as keyof typeof CANONICAL_SKELETON;
  const ratio = CANONICAL_SKELETON[forward] ?? CANONICAL_SKELETON[reverse];
  if (ratio === undefined) throw new Error(`Missing canonical skeleton ratio for ${a}:${b}`);
  return ratio;
}

function floorAndCenter(
  joints: Record<JointName, Vec3>,
  groundContacts: readonly BodyPart[] | undefined,
): Record<JointName, Vec3> {
  const contactJoints = groundContacts && groundContacts.length > 0
    ? groundContacts.map((part) => CONTACT_TO_JOINT[part])
    : (['left_ankle', 'right_ankle'] as const);
  const floorY = Math.min(...contactJoints.map((jointName) => joints[jointName].y));
  const pelvis = joints.pelvis;

  return Object.fromEntries(JOINT_NAMES.map((jointName) => {
    const joint = joints[jointName];
    return [jointName, {
      x: joint.x - pelvis.x + WORLD_FRAME.pelvis_origin.x,
      y: joint.y - floorY + WORLD_FRAME.floor_y,
      z: joint.z - pelvis.z + WORLD_FRAME.pelvis_origin.z,
    }];
  })) as Record<JointName, Vec3>;
}

function cloneJoints(joints: Record<JointName, Vec3>): Record<JointName, Vec3> {
  return Object.fromEntries(JOINT_NAMES.map((jointName) => [jointName, { ...joints[jointName] }])) as Record<JointName, Vec3>;
}

function unit(vec: Vec3): Vec3 {
  const length = Math.hypot(vec.x, vec.y, vec.z);
  if (length < 1e-6) return { x: 0, y: 1, z: 0 };
  return {
    x: vec.x / length,
    y: vec.y / length,
    z: vec.z / length,
  };
}

function distance(a: Vec3, b: Vec3): number {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}
