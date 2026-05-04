import type { CanonicalPose, JointName, BodyPart, GingaSide, Stance } from './types.js';
import { JOINT_NAMES } from './types.js';

export function mirrorPose(pose: CanonicalPose): CanonicalPose {
  const mirroredJoints: CanonicalPose['joints'] = {} as any;

  for (const jointName of JOINT_NAMES) {
    const mirroredName = getMirroredJointName(jointName);
    const originalJoint = pose.joints[jointName];
    mirroredJoints[mirroredName] = {
      x: -originalJoint.x,
      y: originalJoint.y,
      z: originalJoint.z,
    };
  }

  const mirrorBodyPart = (part: BodyPart): BodyPart => {
    if (part === 'left_hand') return 'right_hand';
    if (part === 'right_hand') return 'left_hand';
    if (part === 'left_foot') return 'right_foot';
    if (part === 'right_foot') return 'left_foot';
    if (part === 'left_knee') return 'right_knee';
    if (part === 'right_knee') return 'left_knee';
    return part;
  };

  return {
    ...pose,
    id: `${pose.id}_MIRROR`,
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

function mirrorStance(stance: Stance): Stance {
  if (stance.id === 'rlb') {
    return { id: 'llb', ginga_side: 'left_back' };
  }
  if (stance.id === 'llb') {
    return { id: 'rlb', ginga_side: 'right_back' };
  }
  return { ...stance, ginga_side: flipGingaSide(stance.ginga_side) };
}

function flipGingaSide(side?: GingaSide): GingaSide | undefined {
  if (side === 'left_back') return 'right_back';
  if (side === 'right_back') return 'left_back';
  return side;
}

function getMirroredJointName(name: JointName): JointName {
  if (name.startsWith('left_')) return name.replace('left_', 'right_') as JointName;
  if (name.startsWith('right_')) return name.replace('right_', 'left_') as JointName;
  return name;
}
