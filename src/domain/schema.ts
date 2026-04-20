import { AU_CANONICAL_ORDER } from './au.js';
import { JOINT_NAMES } from './types.js';
import type {
  BodyPart,
  CanonicalPose,
  CanonicalPoseId,
  Momentum,
  Movement,
  PoseRole,
  Transition,
  Vec3,
} from './types.js';

const VALID_POSE_IDS = new Set<CanonicalPoseId>(AU_CANONICAL_ORDER);
const VALID_ROLES = new Set<PoseRole>(['start_exit', 'entry_tilt', 'inversion', 'exit_tilt', 'step_exit']);
const VALID_BODY_PARTS = new Set<BodyPart>([
  'head',
  'left_hand',
  'right_hand',
  'left_foot',
  'right_foot',
  'left_knee',
  'right_knee',
  'pelvis',
]);
const VALID_MOMENTUM = new Set<Momentum>(['creating', 'maintaining', 'recovering']);

export class MovementValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'MovementValidationError';
  }
}

function fail(message: string): never {
  throw new MovementValidationError(message);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readString(record: Record<string, unknown>, key: string, path: string): string {
  const value = record[key];
  if (typeof value !== 'string' || value.length === 0) {
    fail(`${path}.${key} must be a non-empty string`);
  }
  return value;
}

function readOptionalString(record: Record<string, unknown>, key: string, path: string): string | undefined {
  const value = record[key];
  if (value === undefined) return undefined;
  if (typeof value !== 'string') {
    fail(`${path}.${key} must be a string when present`);
  }
  return value;
}

function readFiniteNumber(record: Record<string, unknown>, key: string, path: string): number {
  const value = record[key];
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    fail(`${path}.${key} must be a finite number`);
  }
  return value;
}

function parseMomentum(value: unknown, path: string): Momentum | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== 'string' || !VALID_MOMENTUM.has(value as Momentum)) {
    fail(`${path} must be one of creating, maintaining, recovering`);
  }
  return value as Momentum;
}

function parseVec3(value: unknown, path: string): Vec3 {
  if (!isRecord(value)) fail(`${path} must be an object`);
  return {
    x: readFiniteNumber(value, 'x', path),
    y: readFiniteNumber(value, 'y', path),
    z: readFiniteNumber(value, 'z', path),
  };
}

function parseBodyParts(value: unknown, path: string): BodyPart[] {
  if (!Array.isArray(value)) fail(`${path} must be an array`);
  return value.map((item, index) => {
    if (typeof item !== 'string' || !VALID_BODY_PARTS.has(item as BodyPart)) {
      fail(`${path}[${index}] must be a known body part`);
    }
    return item as BodyPart;
  });
}

function parsePoseId(value: string, path: string): CanonicalPoseId {
  if (!VALID_POSE_IDS.has(value as CanonicalPoseId)) {
    fail(`${path} must be one of ${AU_CANONICAL_ORDER.join(', ')}`);
  }
  return value as CanonicalPoseId;
}

function parseCanonicalPose(value: unknown, index: number): CanonicalPose {
  const path = `canonical_poses[${index}]`;
  if (!isRecord(value)) fail(`${path} must be an object`);

  const id = parsePoseId(readString(value, 'id', path), `${path}.id`);
  const roleValue = readString(value, 'role', path);
  if (!VALID_ROLES.has(roleValue as PoseRole)) {
    fail(`${path}.role must be a known pose role`);
  }

  const jointsValue = value.joints;
  if (!isRecord(jointsValue)) fail(`${path}.joints must be an object`);
  const joints = Object.fromEntries(
    JOINT_NAMES.map((jointName) => [jointName, parseVec3(jointsValue[jointName], `${path}.joints.${jointName}`)]),
  ) as CanonicalPose['joints'];

  const bodyValue = value.body;
  if (!isRecord(bodyValue)) fail(`${path}.body must be an object`);

  const anglesValue = value.angles;
  if (!isRecord(anglesValue)) fail(`${path}.angles must be an object`);

  const phaseValue = value.phase;
  if (!isRecord(phaseValue)) fail(`${path}.phase must be an object`);

  return {
    ...value,
    id,
    label: readString(value, 'label', path),
    role: roleValue as PoseRole,
    joints,
    body: {
      ground_contacts: parseBodyParts(bodyValue.ground_contacts, `${path}.body.ground_contacts`),
      airborne_parts: parseBodyParts(bodyValue.airborne_parts, `${path}.body.airborne_parts`),
    },
    angles: {
      ...anglesValue,
      rotation_degrees: readFiniteNumber(anglesValue, 'rotation_degrees', `${path}.angles`),
      notes: readOptionalString(anglesValue, 'notes', `${path}.angles`),
    },
    phase: {
      ...phaseValue,
      entrada: readOptionalString(phaseValue, 'entrada', `${path}.phase`),
      exit: readOptionalString(phaseValue, 'exit', `${path}.phase`),
      momentum: parseMomentum(phaseValue.momentum, `${path}.phase.momentum`),
      rhythm: readOptionalString(phaseValue, 'rhythm', `${path}.phase`),
    },
  };
}

function parseTransition(value: unknown, index: number): Transition {
  const path = `transitions[${index}]`;
  if (!isRecord(value)) fail(`${path} must be an object`);

  const rhythmCount = value.rhythm_count;
  if (
    rhythmCount !== undefined &&
    rhythmCount !== null &&
    (typeof rhythmCount !== 'number' || !Number.isFinite(rhythmCount))
  ) {
    fail(`${path}.rhythm_count must be a finite number, null, or omitted`);
  }

  return {
    ...value,
    id: readString(value, 'id', path),
    from: parsePoseId(readString(value, 'from', path), `${path}.from`),
    to: parsePoseId(readString(value, 'to', path), `${path}.to`),
    description: readOptionalString(value, 'description', path),
    momentum: parseMomentum(value.momentum, `${path}.momentum`),
    rhythm_count: rhythmCount === undefined ? undefined : (rhythmCount as number | null),
  };
}

export function assertCompletePose(pose: CanonicalPose): void {
  for (const jointName of JOINT_NAMES) {
    const joint = pose.joints[jointName];
    if (!joint) fail(`${pose.id} is missing joint ${jointName}`);
    for (const axis of ['x', 'y', 'z'] as const) {
      if (typeof joint[axis] !== 'number' || !Number.isFinite(joint[axis])) {
        fail(`${pose.id}.${jointName}.${axis} must be a finite number`);
      }
    }
  }
}

export function assertAuCanonicalOrder(movement: Movement): void {
  const actual = movement.canonical_poses.map((pose) => pose.id);
  if (actual.length !== AU_CANONICAL_ORDER.length) {
    fail(`au must contain exactly ${AU_CANONICAL_ORDER.length} canonical poses`);
  }
  for (let index = 0; index < AU_CANONICAL_ORDER.length; index += 1) {
    if (actual[index] !== AU_CANONICAL_ORDER[index]) {
      fail(`au canonical pose ${index + 1} must be ${AU_CANONICAL_ORDER[index]}, got ${actual[index] ?? 'missing'}`);
    }
  }
}

function assertTransitions(movement: Movement): void {
  if (movement.transitions.length !== AU_CANONICAL_ORDER.length - 1) {
    fail(`au must contain exactly ${AU_CANONICAL_ORDER.length - 1} transitions`);
  }

  const poseIds = new Set(movement.canonical_poses.map((pose) => pose.id));
  movement.transitions.forEach((transition, index) => {
    if (!poseIds.has(transition.from)) fail(`${transition.id}.from references a missing pose`);
    if (!poseIds.has(transition.to)) fail(`${transition.id}.to references a missing pose`);
    const expectedFrom = AU_CANONICAL_ORDER[index];
    const expectedTo = AU_CANONICAL_ORDER[index + 1];
    if (transition.from !== expectedFrom || transition.to !== expectedTo) {
      fail(`transition ${index + 1} must connect ${expectedFrom} to ${expectedTo}`);
    }
  });
}

export function parseMovementJson(input: unknown): Movement {
  if (!isRecord(input)) fail('movement JSON must be an object');

  const id = readString(input, 'id', 'movement');
  if (id !== 'au') fail('only movement id "au" is supported in beta');

  const name = readString(input, 'name', 'movement');
  if (name !== 'Au') fail('movement.name must be "Au"');

  if (!Array.isArray(input.canonical_poses)) fail('movement.canonical_poses must be an array');
  if (!Array.isArray(input.transitions)) fail('movement.transitions must be an array');

  const movement: Movement = {
    ...input,
    id,
    name,
    canonical_poses: input.canonical_poses.map(parseCanonicalPose),
    transitions: input.transitions.map(parseTransition),
  };

  assertAuCanonicalOrder(movement);
  movement.canonical_poses.forEach(assertCompletePose);
  assertTransitions(movement);

  return movement;
}
