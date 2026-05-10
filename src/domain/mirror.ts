import type { BodyPart, CanonicalPose, JointName, MotionAnnotation, MotionLimb, MovementParameters, Stance } from './types.js';
import { flipGingaSide } from './stance.js';
import { JOINT_NAMES } from './types.js';
import { assertNever } from '../fp/exhaustive.js';
import { optionalPropertyFromUndefined } from '../fp/optional.js';

export function mirrorPose(pose: CanonicalPose): CanonicalPose {
  const mirroredJoints = Object.fromEntries(JOINT_NAMES.map((jointName) => {
    const mirroredName = getMirroredJointName(jointName);
    const originalJoint = pose.joints[jointName];
    return [mirroredName, {
      x: -originalJoint.x,
      y: originalJoint.y,
      z: originalJoint.z,
    }];
  })) as CanonicalPose['joints'];

  return {
    ...pose,
    id: `${pose.id}_MIRROR`,
    label: mirrorLabel(pose.label),
    joints: mirroredJoints,
    body: {
      ground_contacts: pose.body.ground_contacts.map(mirrorBodyPart),
      airborne_parts: pose.body.airborne_parts.map(mirrorBodyPart),
    },
    angles: {
      ...pose.angles,
      rotation_degrees: -pose.angles.rotation_degrees,
    },
    stance: mirrorStance(pose.stance),
  };
}

export function mirrorBodyPart(part: BodyPart): BodyPart {
  if (part === 'left_hand') return 'right_hand';
  if (part === 'right_hand') return 'left_hand';
  if (part === 'left_foot') return 'right_foot';
  if (part === 'right_foot') return 'left_foot';
  if (part === 'left_knee') return 'right_knee';
  if (part === 'right_knee') return 'left_knee';
  return part;
}

export function mirrorDirection(direction: MovementParameters['direction']): MovementParameters['direction'] {
  if (direction === 'left_to_right') return 'right_to_left';
  if (direction === 'right_to_left') return 'left_to_right';
  return 'neutral';
}

export function mirrorMotion(motion: MotionAnnotation): MotionAnnotation {
  switch (motion.kind) {
    case 'lateral':
      return { kind: 'lateral', direction: motion.direction === 'left' ? 'right' : 'left' };
    case 'spin':
      return { kind: 'spin', direction: mirrorSpinDirection(motion.direction) };
    case 'linear': {
      const limb = mirrorLimb(motion.limb);
      return {
        kind: 'linear',
        angle_degrees: 180 - motion.angle_degrees,
        ...optionalPropertyFromUndefined('limb', limb),
      };
    }
    case 'limb_arc': {
      const mirrored: MotionAnnotation = {
        kind: 'limb_arc',
        limb: mirrorLimb(motion.limb),
        direction: mirrorSpinDirection(motion.direction),
      };
      if (motion.arc_position !== undefined) {
        mirrored.arc_position = (180 - motion.arc_position + 360) % 360;
      }
      return mirrored;
    }
    default:
      return assertNever(motion);
  }
}

export function mirrorLimb(limb: MotionLimb): MotionLimb;
export function mirrorLimb(limb: MotionLimb | undefined): MotionLimb | undefined;
export function mirrorLimb(limb: MotionLimb | undefined): MotionLimb | undefined {
  if (limb === 'left_leg') return 'right_leg';
  if (limb === 'right_leg') return 'left_leg';
  if (limb === 'left_arm') return 'right_arm';
  if (limb === 'right_arm') return 'left_arm';
  return undefined;
}

function mirrorStance(stance: Stance): Stance {
  if (stance.id === 'rlb') {
    return { id: 'llb', ginga_side: 'left_back' };
  }
  if (stance.id === 'llb') {
    return { id: 'rlb', ginga_side: 'right_back' };
  }
  return {
    id: stance.id,
    ...optionalPropertyFromUndefined('ginga_side', flipGingaSide(stance.ginga_side)),
  };
}

function mirrorSpinDirection(direction: 'clockwise' | 'counter_clockwise'): 'clockwise' | 'counter_clockwise' {
  return direction === 'clockwise' ? 'counter_clockwise' : 'clockwise';
}

function getMirroredJointName(name: JointName): JointName {
  if (name.startsWith('left_')) return name.replace('left_', 'right_') as JointName;
  if (name.startsWith('right_')) return name.replace('right_', 'left_') as JointName;
  return name;
}

function mirrorLabel(label: string): string {
  return label
    .replace(/\bright\b/gi, '\x01')
    .replace(/\bleft\b/gi, 'right')
    .replace(/\x01/g, 'left');
}
