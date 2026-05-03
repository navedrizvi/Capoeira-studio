import { AU_CANONICAL_ORDER, movementPoseOrder } from './au.js';
import { JOINT_NAMES } from './types.js';
import type {
  BodyPart,
  CanonicalPoseId,
  CapoeiraUniverse,
  Lineage,
  LineageId,
  Momentum,
  Movement,
  MovementId,
  MovementParameters,
  PoseAtom,
  PoseInterface,
  PoseRole,
  ResolvedMovement,
  Rhythm,
  RhythmId,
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
const VALID_RHYTHMS = new Set<RhythmId>(['beta_even_5']);
const VALID_LINEAGES = new Set<LineageId>(['neutral_beta']);
const VALID_MOVEMENTS = new Set<MovementId>(['au']);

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

function parseMovementId(value: unknown, path: string): MovementId {
  if (typeof value !== 'string' || !VALID_MOVEMENTS.has(value as MovementId)) {
    fail(`${path} must be au`);
  }
  return value as MovementId;
}

function parseRhythmId(value: unknown, path: string): RhythmId {
  if (typeof value !== 'string' || !VALID_RHYTHMS.has(value as RhythmId)) {
    fail(`${path} must be beta_even_5`);
  }
  return value as RhythmId;
}

function parseLineageId(value: unknown, path: string): LineageId {
  if (typeof value !== 'string' || !VALID_LINEAGES.has(value as LineageId)) {
    fail(`${path} must be neutral_beta`);
  }
  return value as LineageId;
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

function parsePoseAtom(value: unknown, index: number): PoseAtom {
  const path = `pose_atoms[${index}]`;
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
  ) as PoseAtom['joints'];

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

function parsePoseInterface(value: unknown, path: string): PoseInterface {
  if (!isRecord(value)) fail(`${path} must be an object`);
  if (!Array.isArray(value.through)) fail(`${path}.through must be an array`);
  return {
    entry: parsePoseId(readString(value, 'entry', path), `${path}.entry`),
    through: value.through.map((poseId, index) => {
      if (typeof poseId !== 'string') fail(`${path}.through[${index}] must be a pose id`);
      return parsePoseId(poseId, `${path}.through[${index}]`);
    }),
    exit: parsePoseId(readString(value, 'exit', path), `${path}.exit`),
  };
}

function parseParameters(value: unknown, path: string): MovementParameters {
  if (!isRecord(value)) fail(`${path} must be an object`);
  const direction = readString(value, 'direction', path);
  if (direction !== 'left_to_right' && direction !== 'right_to_left') {
    fail(`${path}.direction must be left_to_right or right_to_left`);
  }
  const view = readString(value, 'view', path);
  if (view !== 'front') fail(`${path}.view must be front`);
  return { direction, view };
}

function parseTransition(value: unknown, index: number): Transition {
  const path = `movements[0].transitions[${index}]`;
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

function parseMovement(value: unknown, index: number): Movement {
  const path = `movements[${index}]`;
  if (!isRecord(value)) fail(`${path} must be an object`);

  const kind = readString(value, 'kind', path);
  if (kind !== 'reversible_pose_function') {
    fail(`${path}.kind must be reversible_pose_function`);
  }

  const inverseValue = value.inverse;
  if (!isRecord(inverseValue)) fail(`${path}.inverse must be an object`);
  const inverseId = readString(inverseValue, 'id', `${path}.inverse`);
  if (inverseId !== 'au_inverse') fail(`${path}.inverse.id must be au_inverse`);

  if (!Array.isArray(value.transitions)) fail(`${path}.transitions must be an array`);

  return {
    ...value,
    id: parseMovementId(value.id, `${path}.id`),
    name: readString(value, 'name', path) as 'Au',
    kind,
    parameters: parseParameters(value.parameters, `${path}.parameters`),
    pose_interface: parsePoseInterface(value.pose_interface, `${path}.pose_interface`),
    inverse: {
      ...inverseValue,
      id: inverseId as 'au_inverse',
      pose_interface: parsePoseInterface(inverseValue.pose_interface, `${path}.inverse.pose_interface`),
    },
    rhythm_contract: parseRhythmId(value.rhythm_contract, `${path}.rhythm_contract`),
    lineage_dialect: parseLineageId(value.lineage_dialect, `${path}.lineage_dialect`),
    transitions: value.transitions.map(parseTransition),
  };
}

function parseRhythm(value: unknown, index: number): Rhythm {
  const path = `rhythms[${index}]`;
  if (!isRecord(value)) fail(`${path} must be an object`);
  return {
    ...value,
    id: parseRhythmId(value.id, `${path}.id`),
    name: readString(value, 'name', path),
    composition_rule: readString(value, 'composition_rule', path),
  };
}

function parseLineage(value: unknown, index: number): Lineage {
  const path = `lineages[${index}]`;
  if (!isRecord(value)) fail(`${path} must be an object`);
  return {
    ...value,
    id: parseLineageId(value.id, `${path}.id`),
    name: readString(value, 'name', path),
    dialect_notes: readString(value, 'dialect_notes', path),
  };
}

export function assertCompletePose(pose: PoseAtom): void {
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

export function assertAuCanonicalOrder(movement: ResolvedMovement): void {
  const actual = movementPoseOrder(movement);
  if (actual.length !== AU_CANONICAL_ORDER.length) {
    fail(`au must contain exactly ${AU_CANONICAL_ORDER.length} pose references`);
  }
  for (let index = 0; index < AU_CANONICAL_ORDER.length; index += 1) {
    if (actual[index] !== AU_CANONICAL_ORDER[index]) {
      fail(`au pose reference ${index + 1} must be ${AU_CANONICAL_ORDER[index]}, got ${actual[index] ?? 'missing'}`);
    }
  }
}

function assertPoseAtoms(universe: CapoeiraUniverse): void {
  const actual = universe.pose_atoms.map((pose) => pose.id);
  if (actual.length !== AU_CANONICAL_ORDER.length) {
    fail(`universe must contain exactly ${AU_CANONICAL_ORDER.length} pose atoms for beta`);
  }
  for (let index = 0; index < AU_CANONICAL_ORDER.length; index += 1) {
    if (actual[index] !== AU_CANONICAL_ORDER[index]) {
      fail(`pose atom ${index + 1} must be ${AU_CANONICAL_ORDER[index]}, got ${actual[index] ?? 'missing'}`);
    }
  }
}

function assertTransitions(movement: ResolvedMovement): void {
  if (movement.transitions.length !== AU_CANONICAL_ORDER.length - 1) {
    fail(`au must contain exactly ${AU_CANONICAL_ORDER.length - 1} transitions`);
  }

  const poseIds = new Set(movement.pose_atoms.map((pose) => pose.id));
  movement.transitions.forEach((transition, index) => {
    if (!poseIds.has(transition.from)) fail(`${transition.id}.from references a missing pose atom`);
    if (!poseIds.has(transition.to)) fail(`${transition.id}.to references a missing pose atom`);
    const expectedFrom = AU_CANONICAL_ORDER[index];
    const expectedTo = AU_CANONICAL_ORDER[index + 1];
    if (transition.from !== expectedFrom || transition.to !== expectedTo) {
      fail(`transition ${index + 1} must connect ${expectedFrom} to ${expectedTo}`);
    }
  });
}

export function parseCapoeiraUniverseJson(input: unknown): CapoeiraUniverse {
  if (!isRecord(input)) fail('capoeira universe JSON must be an object');

  const id = readString(input, 'id', 'universe');
  if (id !== 'capoeira-beta-universe') fail('universe.id must be capoeira-beta-universe');

  if (!Array.isArray(input.pose_atoms)) fail('universe.pose_atoms must be an array');
  if (!Array.isArray(input.movements)) fail('universe.movements must be an array');
  if (!Array.isArray(input.rhythms)) fail('universe.rhythms must be an array');
  if (!Array.isArray(input.lineages)) fail('universe.lineages must be an array');

  const universe: CapoeiraUniverse = {
    ...input,
    id,
    name: readString(input, 'name', 'universe'),
    pose_atoms: input.pose_atoms.map(parsePoseAtom),
    movements: input.movements.map(parseMovement),
    sequences: Array.isArray(input.sequences) ? [] : [],
    dialogues: Array.isArray(input.dialogues) ? [] : [],
    rhythms: input.rhythms.map(parseRhythm),
    lineages: input.lineages.map(parseLineage),
  };

  assertPoseAtoms(universe);
  universe.pose_atoms.forEach(assertCompletePose);
  return universe;
}

export function resolveMovement(universe: CapoeiraUniverse, movementId: MovementId): ResolvedMovement {
  const movement = universe.movements.find((candidate) => candidate.id === movementId);
  if (!movement) fail(`missing movement ${movementId}`);

  const poseMap = new Map(universe.pose_atoms.map((pose) => [pose.id, pose]));
  const pose_atoms = movementPoseOrder(movement).map((poseId) => {
    const pose = poseMap.get(poseId);
    if (!pose) fail(`${movement.id} references missing pose atom ${poseId}`);
    return pose;
  });

  const resolved = { ...movement, pose_atoms };
  assertAuCanonicalOrder(resolved);
  assertTransitions(resolved);
  return resolved;
}

export function parseMovementJson(input: unknown): ResolvedMovement {
  return resolveMovement(parseCapoeiraUniverseJson(input), 'au');
}
