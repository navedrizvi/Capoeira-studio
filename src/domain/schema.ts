import { Array as Arr, Either, Option } from 'effect';
import { mirrorDirection, mirrorMotion, mirrorPose } from './mirror.js';
import { JOINT_NAMES } from './types.js';
import { deriveWeightTrajectory } from './weight_trajectory.js';
import * as NonEmpty from '../fp/nonEmpty.js';
import { optionalPropertyFromUndefined } from '../fp/optional.js';
import type { RawCapoeiraUniverseJson } from './raw.js';
import type {
  BodyPart,
  CanonicalPoseId,
  CapoeiraUniverse,
  JointName,
  Lineage,
  Momentum,
  MotionAnnotation,
  Movement,
  MovementDescription,
  MovementKind,
  MovementAction,
  MovementCheckpointAnnotation,
  MovementId,
  MovementParameters,
  MovementPoseOrder,
  PoseMarker,
  PoseMarkerKind,
  PoseProvenance,
  CanonicalPose,
  PoseInterface,
  PoseRole,
  ResolvedMovement,
  Rhythm,
  Stance,
  StanceId,
  GingaSide,
  Sequencia,
  Transition,
  Vec3,
  WeightTrajectory,
} from './types.js';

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
const VALID_MOVEMENT_KINDS = new Set<MovementKind>(['reversible_pose_function', 'cyclic_oscillation']);
const VALID_GINGA_SIDES = new Set(['left_back', 'right_back']);
const VALID_POSE_MARKERS = new Set<PoseMarkerKind>(['optional', 'variation']);
const VALID_STANCE_IDS = new Set<StanceId>(['rlb', 'llb', 'cocorinha', 'esquiva_lado', 'transient']);
const VALID_INGEST_METHODS = new Set(['pose_model', 'llm_geometry', 'hybrid']);
const VALID_POSE_ROLES = new Set<PoseRole>([
  'aerial_entry',
  'aerial_exit',
  'aerial_inversion',
  'entry_tilt',
  'evasion',
  'exit_tilt',
  'ginga_stance',
  'inversion',
  'kick_follow_through',
  'kick_peak',
  'kick_prepare',
  'kick_recovery',
  'kick_start',
  'one_hand_exit',
  'one_hand_inversion',
  'start_exit',
  'step_back',
  'step_exit',
  'step_feint',
]);

export class MovementValidationError extends Error {
  readonly issue: DomainError;

  constructor(issue: DomainError | string) {
    const normalizedIssue = typeof issue === 'string'
      ? { kind: 'validation' as const, message: issue }
      : issue;
    super(normalizedIssue.message);
    this.name = 'MovementValidationError';
    this.issue = normalizedIssue;
  }
}

export type DomainError =
  | { kind: 'validation'; message: string; path?: string }
  | { kind: 'unexpected'; message: string };

export type DomainResult<A> = Either.Either<A, DomainError>;

function toDomainError(error: unknown): DomainError {
  return error instanceof MovementValidationError
    ? error.issue
    : { kind: 'unexpected', message: error instanceof Error ? error.message : String(error) };
}

function fail(message: string): never {
  throw new MovementValidationError({ kind: 'validation', message });
}

export function movementPoseOrder(movement: Movement): MovementPoseOrder {
  return [
    movement.pose_interface.entry,
    ...movement.pose_interface.through,
    movement.pose_interface.exit,
  ] as MovementPoseOrder;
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

function readStringArray(record: Record<string, unknown>, key: string, path: string): string[] {
  const value = record[key];
  if (!Array.isArray(value)) fail(`${path}.${key} must be an array`);
  return value.map((item, index) => {
    if (typeof item !== 'string' || item.length === 0) {
      fail(`${path}.${key}[${index}] must be a non-empty string`);
    }
    return item;
  });
}

function readFiniteNumber(record: Record<string, unknown>, key: string, path: string): number {
  const value = record[key];
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    fail(`${path}.${key} must be a finite number`);
  }
  return value;
}

function parseId(value: unknown, path: string): string {
  if (typeof value !== 'string' || value.length === 0) {
    fail(`${path} must be a non-empty string`);
  }
  return value;
}

function parseMovementId(value: unknown, path: string): MovementId {
  return parseId(value, path);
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

function cloneJoints(joints: CanonicalPose['joints']): CanonicalPose['joints'] {
  return Object.fromEntries(JOINT_NAMES.map((jointName) => [jointName, { ...joints[jointName] }])) as CanonicalPose['joints'];
}

function emptyJoints(): CanonicalPose['joints'] {
  return Object.fromEntries(JOINT_NAMES.map((jointName) => [jointName, { x: 0, y: 0, z: 0 }])) as CanonicalPose['joints'];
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

function parsePoseMarkers(value: unknown, path: string): PoseMarker[] {
  if (value === undefined) return [];
  if (!Array.isArray(value)) fail(`${path} must be an array when present`);
  return value.map((item, index) => {
    const markerPath = `${path}[${index}]`;
    if (!isRecord(item)) fail(`${markerPath} must be an object`);
    const kind = readString(item, 'kind', markerPath);
    if (!VALID_POSE_MARKERS.has(kind as PoseMarkerKind)) {
      fail(`${markerPath}.kind must be optional or variation`);
    }
    return {
      kind: kind as PoseMarkerKind,
      ...optionalPropertyFromUndefined('label', readOptionalString(item, 'label', markerPath)),
      ...optionalPropertyFromUndefined('notes', readOptionalString(item, 'notes', markerPath)),
    };
  });
}

function parsePoseProvenance(value: unknown, path: string): PoseProvenance {
  if (value === undefined) return { kind: 'hand_authored' };
  if (!isRecord(value)) fail(`${path} must be an object`);
  const kind = readString(value, 'kind', path);
  if (kind === 'hand_authored') return { kind };
  if (kind !== 'captured') {
    fail(`${path}.kind must be hand_authored or captured`);
  }
  const source = value.source;
  if (!isRecord(source)) fail(`${path}.source must be an object`);
  const ingestMethod = readString(source, 'ingest_method', `${path}.source`);
  if (!VALID_INGEST_METHODS.has(ingestMethod)) {
    fail(`${path}.source.ingest_method must be pose_model, llm_geometry, or hybrid`);
  }
  return {
    kind,
    source: {
      image_path: readString(source, 'image_path', `${path}.source`),
      ingest_method: ingestMethod as 'pose_model' | 'llm_geometry' | 'hybrid',
      captured_at: readString(source, 'captured_at', `${path}.source`),
    },
    author: readString(value, 'author', path),
  };
}

function parsePoseId(value: string, path: string): CanonicalPoseId {
  if (value.length === 0) {
    fail(`${path} must be a non-empty pose id`);
  }
  return value;
}

function parsePoseRole(value: unknown, path: string): PoseRole {
  if (typeof value !== 'string' || !VALID_POSE_ROLES.has(value as PoseRole)) {
    fail(`${path} must be a known pose role`);
  }
  return value as PoseRole;
}

function parseStance(value: unknown, path: string): Stance {
  if (!isRecord(value)) fail(`${path} must be an object`);
  const id = readString(value, 'id', path) as StanceId;
  if (!VALID_STANCE_IDS.has(id)) {
    fail(`${path}.id must be a known stance id`);
  }
  const ginga_side = readOptionalString(value, 'ginga_side', path) as GingaSide | undefined;
  if (ginga_side && !VALID_GINGA_SIDES.has(ginga_side)) {
    fail(`${path}.ginga_side must be left_back or right_back when present`);
  }
  if (id === 'rlb' && ginga_side !== 'right_back') {
    fail(`${path}.ginga_side must be right_back for rlb`);
  }
  if (id === 'llb' && ginga_side !== 'left_back') {
    fail(`${path}.ginga_side must be left_back for llb`);
  }
  if (id !== 'rlb' && id !== 'llb' && ginga_side !== undefined) {
    fail(`${path}.ginga_side is only allowed for rlb or llb`);
  }
  return {
    id,
    ...optionalPropertyFromUndefined('ginga_side', ginga_side),
  };
}

function parseCanonicalPose(value: unknown, index: number): CanonicalPose {
  const path = `pose_atoms[${index}]`;
  if (!isRecord(value)) fail(`${path} must be an object`);

  const id = parsePoseId(readString(value, 'id', path), `${path}.id`);
  const derivedFrom = readOptionalString(value, 'derived_from', path);
  const role = parsePoseRole(value.role, `${path}.role`);
  if (derivedFrom && ('joints' in value || 'body' in value || 'angles' in value)) {
    fail(`${path} cannot author joints, body, or angles when derived_from is present`);
  }

  const jointsValue = value.joints;
  if (!derivedFrom && !isRecord(jointsValue)) fail(`${path}.joints must be an object`);
  const joints = isRecord(jointsValue)
    ? (Object.fromEntries(
        JOINT_NAMES.map((jointName) => [jointName, parseVec3(jointsValue[jointName], `${path}.joints.${jointName}`)]),
      ) as CanonicalPose['joints'])
    : emptyJoints();

  const bodyValue = value.body;
  if (!derivedFrom && !isRecord(bodyValue)) fail(`${path}.body must be an object`);

  const anglesValue = value.angles;
  if (!derivedFrom && !isRecord(anglesValue)) fail(`${path}.angles must be an object`);

  const phaseValue = value.phase;
  if (!isRecord(phaseValue)) fail(`${path}.phase must be an object`);

  return {
    id,
    label: readString(value, 'label', path),
    role,
    markers: parsePoseMarkers(value.markers, `${path}.markers`),
    stance: parseStance(value.stance, `${path}.stance`),
    provenance: parsePoseProvenance(value.provenance, `${path}.provenance`),
    joints,
    body: isRecord(bodyValue)
      ? {
          ground_contacts: parseBodyParts(bodyValue.ground_contacts, `${path}.body.ground_contacts`),
          airborne_parts: parseBodyParts(bodyValue.airborne_parts, `${path}.body.airborne_parts`),
        }
      : { ground_contacts: [], airborne_parts: [] },
    angles: isRecord(anglesValue)
      ? {
          rotation_degrees: readFiniteNumber(anglesValue, 'rotation_degrees', `${path}.angles`),
          ...optionalPropertyFromUndefined('notes', readOptionalString(anglesValue, 'notes', `${path}.angles`)),
        }
      : { rotation_degrees: 0 },
    phase: {
      ...optionalPropertyFromUndefined('entrada', readOptionalString(phaseValue, 'entrada', `${path}.phase`)),
      ...optionalPropertyFromUndefined('exit', readOptionalString(phaseValue, 'exit', `${path}.phase`)),
      ...optionalPropertyFromUndefined('momentum', parseMomentum(phaseValue.momentum, `${path}.phase.momentum`)),
      ...optionalPropertyFromUndefined('rhythm', readOptionalString(phaseValue, 'rhythm', `${path}.phase`)),
    },
    ...optionalPropertyFromUndefined('derived_from', derivedFrom),
    ...(value.suppress_panel_motion === true ? { suppress_panel_motion: true as const } : {}),
  };
}

function applyModifiers(pose: CanonicalPose, modifiers: unknown[]): void {
  for (const mod of modifiers) {
    if (!isRecord(mod)) continue;
    const op = mod.op;
    if (op === 'translate_joint') {
      const joint = mod.joint as JointName;
      const delta = mod.delta as Partial<Vec3>;
      if (joint && pose.joints[joint]) {
        if (delta.x !== undefined) pose.joints[joint].x += delta.x;
        if (delta.y !== undefined) pose.joints[joint].y += delta.y;
        if (delta.z !== undefined) pose.joints[joint].z += delta.z;
      }
    } else if (op === 'rotate_limb') {
      const root = mod.root as JointName;
      const tip = mod.tip as JointName;
      const degrees = mod.degrees as number;
      const axis = mod.axis as 'x' | 'y' | 'z';
      if (root && tip && typeof degrees === 'number' && axis && pose.joints[root] && pose.joints[tip]) {
        const rad = (degrees * Math.PI) / 180;
        const cos = Math.cos(rad);
        const sin = Math.sin(rad);
        const dx = pose.joints[tip].x - pose.joints[root].x;
        const dy = pose.joints[tip].y - pose.joints[root].y;
        const dz = pose.joints[tip].z - pose.joints[root].z;
        let nx = dx, ny = dy, nz = dz;
        if (axis === 'x') { ny = dy * cos - dz * sin; nz = dy * sin + dz * cos; }
        else if (axis === 'y') { nx = dx * cos + dz * sin; nz = -dx * sin + dz * cos; }
        else { nx = dx * cos - dy * sin; ny = dx * sin + dy * cos; }
        pose.joints[tip].x = pose.joints[root].x + nx;
        pose.joints[tip].y = pose.joints[root].y + ny;
        pose.joints[tip].z = pose.joints[root].z + nz;
      }
    } else if (op === 'set_ground_contact') {
      const parts = mod.parts as BodyPart[];
      if (Array.isArray(parts)) {
        pose.body.ground_contacts = parts;
        const allParts: BodyPart[] = ['left_hand', 'right_hand', 'left_foot', 'right_foot', 'left_knee', 'right_knee', 'head', 'pelvis'];
        pose.body.airborne_parts = allParts.filter((p) => !parts.includes(p));
      }
    } else if (op === 'mirror_lr') {
      const mirrored = mirrorPose(pose);
      pose.joints = mirrored.joints;
      pose.body = mirrored.body;
      pose.angles = mirrored.angles;
    }
  }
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
  if (direction !== 'left_to_right' && direction !== 'right_to_left' && direction !== 'neutral') {
    fail(`${path}.direction must be left_to_right, right_to_left, or neutral`);
  }
  const view = readString(value, 'view', path);
  if (view !== 'front') fail(`${path}.view must be front`);
  return { direction, view };
}

function parseMovementKind(value: unknown, path: string): MovementKind {
  if (typeof value !== 'string' || !VALID_MOVEMENT_KINDS.has(value as MovementKind)) {
    fail(`${path} must be reversible_pose_function or cyclic_oscillation`);
  }
  return value as MovementKind;
}

function parseMovementCheckpointAnnotation(
  value: unknown,
  index: number,
  movementPath: string,
): MovementCheckpointAnnotation {
  const path = `${movementPath}.checkpoint_annotations[${index}]`;
  if (!isRecord(value)) fail(`${path} must be an object`);
  const ordinal = readFiniteNumber(value, 'ordinal', path);
  if (!Number.isInteger(ordinal) || ordinal <= 0) {
    fail(`${path}.ordinal must be a positive integer`);
  }
  const action = readString(value, 'action', path) as MovementAction;
  const required = value.required;
  if (typeof required !== 'boolean') {
    fail(`${path}.required must be a boolean`);
  }
  return {
    ordinal,
    pose: parsePoseId(readString(value, 'pose', path), `${path}.pose`),
    action,
    required,
    markers: parsePoseMarkers(value.markers, `${path}.markers`),
    ...optionalPropertyFromUndefined(
      'movement_ref',
      value.movement_ref === undefined ? undefined : parseMovementId(value.movement_ref, `${path}.movement_ref`),
    ),
    ...optionalPropertyFromUndefined('label', readOptionalString(value, 'label', path)),
    ...optionalPropertyFromUndefined(
      'display_motion',
      parseDisplayMotion(value.display_motion, `${path}.display_motion`),
    ),
  };
}

function parseDisplayMotion(value: unknown, path: string): MotionAnnotation | 'suppress' | undefined {
  if (value === undefined) return undefined;
  if (value === 'suppress') return 'suppress';
  return parseMotionAnnotation(value, path);
}

function parseTransition(value: unknown, index: number, movementPath: string): Transition {
  const path = `${movementPath}.transitions[${index}]`;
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
    id: readString(value, 'id', path),
    from: parsePoseId(readString(value, 'from', path), `${path}.from`),
    to: parsePoseId(readString(value, 'to', path), `${path}.to`),
    ...optionalPropertyFromUndefined('description', readOptionalString(value, 'description', path)),
    ...optionalPropertyFromUndefined('momentum', parseMomentum(value.momentum, `${path}.momentum`)),
    ...optionalPropertyFromUndefined('rhythm_count', rhythmCount === undefined ? undefined : (rhythmCount as number | null)),
    ...optionalPropertyFromUndefined('motion', parseMotionAnnotation(value.motion, `${path}.motion`)),
  };
}

function parseMotionAnnotation(value: unknown, path: string): MotionAnnotation | undefined {
  if (value === undefined) return undefined;
  if (!isRecord(value)) fail(`${path} must be an object when present`);
  const kind = readString(value, 'kind', path);
  if (kind === 'linear') {
    const angle = (value as Record<string, unknown>)['angle_degrees'];
    if (typeof angle !== 'number') fail(`${path}.angle_degrees must be a number for linear motion`);
    const limb = (value as Record<string, unknown>)['limb'] as string | undefined;
    if (limb !== undefined && limb !== 'left_leg' && limb !== 'right_leg' && limb !== 'left_arm' && limb !== 'right_arm') {
      fail(`${path}.limb must be left_leg, right_leg, left_arm, or right_arm for linear motion`);
    }
    return {
      kind,
      angle_degrees: angle,
      ...optionalPropertyFromUndefined('limb', limb as 'left_leg' | 'right_leg' | 'left_arm' | 'right_arm' | undefined),
    };
  }
  const direction = readString(value, 'direction', path);
  if (kind === 'lateral') {
    if (direction !== 'left' && direction !== 'right') {
      fail(`${path}.direction must be left or right for lateral motion`);
    }
    return { kind, direction };
  }
  if (kind === 'spin') {
    if (direction !== 'clockwise' && direction !== 'counter_clockwise') {
      fail(`${path}.direction must be clockwise or counter_clockwise for spin motion`);
    }
    return { kind, direction };
  }
  if (kind === 'limb_arc') {
    if (direction !== 'clockwise' && direction !== 'counter_clockwise') {
      fail(`${path}.direction must be clockwise or counter_clockwise for limb_arc motion`);
    }
    const limb = readString(value, 'limb', path);
    if (limb !== 'left_leg' && limb !== 'right_leg' && limb !== 'left_arm' && limb !== 'right_arm') {
      fail(`${path}.limb must be left_leg, right_leg, left_arm, or right_arm for limb_arc motion`);
    }
    const arc_position = (value as Record<string, unknown>)['arc_position'];
    if (arc_position !== undefined) {
      if (typeof arc_position !== 'number') fail(`${path}.arc_position must be a number`);
      return { kind, limb, direction, arc_position };
    }
    return { kind, limb, direction };
  }
  fail(`${path}.kind must be lateral, spin, limb_arc, or linear`);
}

function parseMovementDescription(value: unknown, movementPath: string): MovementDescription | undefined {
  if (value === undefined) return undefined;
  const path = `${movementPath}.description`;
  if (!isRecord(value)) fail(`${path} must be an object when present`);
  const landing = readString(value, 'landing_intent', path);
  if (landing !== 'same_side' && landing !== 'opposite_side' && landing !== 'paralela' && landing !== 'inverted_recovery' && landing !== 'cyclic') {
    fail(`${path}.landing_intent must be same_side, opposite_side, paralela, inverted_recovery, or cyclic`);
  }
  return {
    intent: readString(value, 'intent', path),
    landing_intent: landing,
    ...optionalPropertyFromUndefined('family', readOptionalString(value, 'family', path)),
    ...optionalPropertyFromUndefined(
      'aliases_extended',
      Array.isArray(value.aliases_extended) ? readStringArray(value, 'aliases_extended', path) : undefined,
    ),
  };
}

function parseMovement(value: unknown, index: number): Movement {
  const path = `movements[${index}]`;
  if (!isRecord(value)) fail(`${path} must be an object`);
  if ('canonical_poses' in value) fail(`${path}.canonical_poses is not allowed; reference top-level pose_atoms`);

  const kind = parseMovementKind(value.kind, `${path}.kind`);
  const poseInterface = parsePoseInterface(value.pose_interface, `${path}.pose_interface`);

  const inverseValue = value.inverse;
  const mirrorOf = value.mirror_of !== undefined ? parseMovementId(value.mirror_of, `${path}.mirror_of`) : undefined;

  if (kind === 'reversible_pose_function' && !mirrorOf && !isRecord(inverseValue)) {
    fail(`${path}.inverse must be an object for reversible_pose_function`);
  }
  if (inverseValue !== undefined && !isRecord(inverseValue)) fail(`${path}.inverse must be an object when present`);

  const transitionsValue = value.transitions;
  const transitions = Array.isArray(transitionsValue)
    ? transitionsValue.map((transition, transitionIndex) => parseTransition(transition, transitionIndex, path))
    : undefined;
  const checkpointAnnotationsValue = value.checkpoint_annotations;
  const checkpoint_annotations = Array.isArray(checkpointAnnotationsValue)
    ? checkpointAnnotationsValue.map((annotation, annotationIndex) =>
        parseMovementCheckpointAnnotation(annotation, annotationIndex, path),
      )
    : undefined;

  return {
    id: parseMovementId(value.id, `${path}.id`),
    name: readString(value, 'name', path),
    kind,
    parameters: parseParameters(value.parameters, `${path}.parameters`),
    pose_interface: poseInterface,
    ...optionalPropertyFromUndefined('mirror_of', mirrorOf),
    ...optionalPropertyFromUndefined(
      'inverse',
      inverseValue === undefined
        ? undefined
        : {
            id: readString(inverseValue, 'id', `${path}.inverse`),
            pose_interface: parsePoseInterface(inverseValue.pose_interface, `${path}.inverse.pose_interface`),
          },
    ),
    rhythm_contract: parseId(value.rhythm_contract, `${path}.rhythm_contract`),
    lineage_dialect: parseId(value.lineage_dialect, `${path}.lineage_dialect`),
    ...optionalPropertyFromUndefined('transitions', transitions),
    ...optionalPropertyFromUndefined('checkpoint_annotations', checkpoint_annotations),
    ...optionalPropertyFromUndefined('description', parseMovementDescription(value.description, path)),
    ...optionalPropertyFromUndefined('weight_trajectory', parseWeightTrajectory(value.weight_trajectory, path)),
  };
}

function parseWeightTrajectory(value: unknown, movementPath: string): WeightTrajectory | undefined {
  if (value === undefined) return undefined;
  const path = `${movementPath}.weight_trajectory`;
  if (!isRecord(value)) fail(`${path} must be an object when present`);
  const net_lateral = readString(value, 'net_lateral', path);
  if (net_lateral !== 'left' && net_lateral !== 'right' && net_lateral !== 'neutral') {
    fail(`${path}.net_lateral must be left, right, or neutral`);
  }
  const net_spin = readString(value, 'net_spin', path);
  if (net_spin !== 'clockwise' && net_spin !== 'counter_clockwise' && net_spin !== 'none') {
    fail(`${path}.net_spin must be clockwise, counter_clockwise, or none`);
  }
  if (!Array.isArray(value.phases)) fail(`${path}.phases must be an array`);
  const phases = value.phases.map((phase, index) => {
    const phasePath = `${path}.phases[${index}]`;
    if (!isRecord(phase)) fail(`${phasePath} must be an object`);
    const from_ordinal = readFiniteNumber(phase, 'from_ordinal', phasePath);
    const to_ordinal = readFiniteNumber(phase, 'to_ordinal', phasePath);
    const motion = parseMotionAnnotation(phase.motion, `${phasePath}.motion`);
    if (!motion) fail(`${phasePath}.motion is required`);
    return { from_ordinal, to_ordinal, motion };
  });
  return { net_lateral, net_spin, phases };
}

function parseRhythm(value: unknown, index: number): Rhythm {
  const path = `rhythms[${index}]`;
  if (!isRecord(value)) fail(`${path} must be an object`);
  return {
    id: parseId(value.id, `${path}.id`),
    name: readString(value, 'name', path),
    composition_rule: readString(value, 'composition_rule', path),
  };
}

function parseLineage(value: unknown, index: number): Lineage {
  const path = `lineages[${index}]`;
  if (!isRecord(value)) fail(`${path} must be an object`);
  return {
    id: parseId(value.id, `${path}.id`),
    name: readString(value, 'name', path),
    dialect_notes: readString(value, 'dialect_notes', path),
  };
}

function assertMovementTransitionChain(movement: Movement | ResolvedMovement, path: string): void {
  if (!movement.transitions) return;
  const poseOrder = movementPoseOrder(movement);
  const adjacentPairs = new Set<string>();
  poseOrder.slice(0, -1).forEach((from, index) => {
    const to = Option.getOrThrowWith(
      Arr.get(poseOrder, index + 1),
      () => new MovementValidationError(`${path}.pose_interface is missing a pose after index ${index}`),
    );
    adjacentPairs.add(`${from}->${to}`);
  });

  const seenPairs = new Set<string>();
  movement.transitions.forEach((transition, index) => {
    const key = `${transition.from}->${transition.to}`;
    if (!adjacentPairs.has(key)) {
      fail(`${path}.transitions[${index}] must connect an adjacent pose_interface pair; got ${transition.from} to ${transition.to}`);
    }
    if (seenPairs.has(key)) {
      fail(`${path}.transitions[${index}] duplicates transition pair ${transition.from} to ${transition.to}`);
    }
    seenPairs.add(key);
  });
}

function assertResolvedTransitionPoseReferences(movement: ResolvedMovement): void {
  const poseIds = new Set(movement.pose_atoms.map((pose) => pose.id));
  movement.transitions?.forEach((transition) => {
    if (!poseIds.has(transition.from)) fail(`${transition.id}.from references a missing pose atom`);
    if (!poseIds.has(transition.to)) fail(`${transition.id}.to references a missing pose atom`);
  });
}

function assertUniqueIds(items: Array<{ id: string }>, path: string): void {
  const ids = new Set<string>();
  for (const item of items) {
    if (ids.has(item.id)) fail(`${path} contains duplicate id ${item.id}`);
    ids.add(item.id);
  }
}

function assertPoseInterfaceReferences(
  poseInterface: PoseInterface,
  poseIds: ReadonlySet<CanonicalPoseId>,
  path: string,
): void {
  const references = [
    ['entry', poseInterface.entry],
    ...poseInterface.through.map((poseId, index): [string, CanonicalPoseId] => [`through[${index}]`, poseId]),
    ['exit', poseInterface.exit],
  ] as const;

  for (const [field, poseId] of references) {
    if (!poseIds.has(poseId)) fail(`${path}.${field} references missing pose atom ${poseId}`);
  }
}

function assertUniverseReferences(universe: CapoeiraUniverse): void {
  assertUniqueIds(universe.pose_atoms, 'universe.pose_atoms');
  assertUniqueIds(universe.movements, 'universe.movements');
  assertUniqueIds(universe.sequences, 'universe.sequences');
  assertUniqueIds(universe.rhythms, 'universe.rhythms');
  assertUniqueIds(universe.lineages, 'universe.lineages');

  const poseIds = new Set(universe.pose_atoms.map((pose) => pose.id));
  const poseMap = new Map(universe.pose_atoms.map((pose) => [pose.id, pose]));
  const movementIds = new Set(universe.movements.map((movement) => movement.id));
  const rhythmIds = new Set(universe.rhythms.map((rhythm) => rhythm.id));
  const lineageIds = new Set(universe.lineages.map((lineage) => lineage.id));

  universe.movements.forEach((movement, index) => {
    const path = `movements[${index}]`;
    if (movement.mirror_of) {
      if (!movementIds.has(movement.mirror_of)) {
        fail(`${path}.mirror_of references missing movement ${movement.mirror_of}`);
      }
      if (movement.mirror_of === movement.id) {
        fail(`${path}.mirror_of cannot reference itself`);
      }
      const source = Option.getOrThrowWith(
        Arr.findFirst(universe.movements, (candidate) => candidate.id === movement.mirror_of),
        () => new MovementValidationError(`${path}.mirror_of references missing movement ${movement.mirror_of}`),
      );
      if (source.mirror_of) {
        fail(`${path}.mirror_of cannot reference another mirrored movement`);
      }
      if (movement.inverse) {
        fail(`${path}.inverse is not allowed on a mirrored movement; the inverse is derived from the source`);
      }
      if (movement.parameters.direction !== mirrorDirection(source.parameters.direction)) {
        fail(`${path}.parameters.direction must mirror ${movement.mirror_of} direction`);
      }
    } else {
      assertPoseInterfaceReferences(movement.pose_interface, poseIds, `${path}.pose_interface`);
    }

    if (!movement.mirror_of && movement.kind === 'cyclic_oscillation' && movement.pose_interface.entry !== movement.pose_interface.exit) {
      fail(`${path}.pose_interface.exit must equal entry for cyclic_oscillation`);
    }
    if (!movement.mirror_of && movement.inverse) {
      assertPoseInterfaceReferences(movement.inverse.pose_interface, poseIds, `${path}.inverse.pose_interface`);
    }
    if (!rhythmIds.has(movement.rhythm_contract)) {
      fail(`${path}.rhythm_contract references missing rhythm ${movement.rhythm_contract}`);
    }
    if (!lineageIds.has(movement.lineage_dialect)) {
      fail(`${path}.lineage_dialect references missing lineage ${movement.lineage_dialect}`);
    }
    if (!movement.mirror_of) {
      movement.transitions?.forEach((transition, transitionIndex) => {
        if (!poseIds.has(transition.from)) {
          fail(`${path}.transitions[${transitionIndex}].from references missing pose atom ${transition.from}`);
        }
        if (!poseIds.has(transition.to)) {
          fail(`${path}.transitions[${transitionIndex}].to references missing pose atom ${transition.to}`);
        }
      });
      assertMovementTransitionChain(movement, path);
    }
    movement.checkpoint_annotations?.forEach((annotation, annotationIndex) => {
      const expectedPose = movementPoseOrder(movement)[annotation.ordinal - 1];
      if (!expectedPose) {
        fail(`${path}.checkpoint_annotations[${annotationIndex}].ordinal is outside the movement pose order`);
      }
      if (annotation.pose !== expectedPose) {
        fail(
          `${path}.checkpoint_annotations[${annotationIndex}].pose must match ordinal ${annotation.ordinal}; expected ${expectedPose}`,
        );
      }
      if (annotation.movement_ref && !movementIds.has(annotation.movement_ref)) {
        fail(`${path}.checkpoint_annotations[${annotationIndex}].movement_ref references missing movement ${annotation.movement_ref}`);
      }
    });
  });

  universe.sequences.forEach((sequencia, index) => {
    const path = `sequences[${index}]`;
    if (sequencia.movement_refs.length === 0) {
      fail(`${path}.movement_refs must have at least one entry`);
    }
    sequencia.movement_refs.forEach((movementRef, refIndex) => {
      if (!movementIds.has(movementRef)) {
        fail(`${path}.movement_refs[${refIndex}] references missing movement ${movementRef}`);
      }
    });

    // Stance-chain check.
    for (let i = 1; i < sequencia.movement_refs.length; i++) {
      const prevRef = Option.getOrThrowWith(
        Arr.get(sequencia.movement_refs, i - 1),
        () => new MovementValidationError(`${path}.movement_refs[${i - 1}] is missing`),
      );
      const currentRef = Option.getOrThrowWith(
        Arr.get(sequencia.movement_refs, i),
        () => new MovementValidationError(`${path}.movement_refs[${i}] is missing`),
      );
      const prev = resolveMovement(universe, prevRef);
      const current = resolveMovement(universe, currentRef);
      const prevExit = Option.getOrThrowWith(
        Arr.last(prev.pose_atoms),
        () => new MovementValidationError(`${prev.id} resolved with no pose atoms`),
      ).stance;
      const currentEntry = Option.getOrThrowWith(
        Arr.head(current.pose_atoms),
        () => new MovementValidationError(`${current.id} resolved with no pose atoms`),
      ).stance;
      if (prevExit.id !== currentEntry.id || prevExit.ginga_side !== currentEntry.ginga_side) {
        fail(
          `${path}: stance mismatch between ${prev.id} (exits ${prevExit.id}${prevExit.ginga_side ? ':' + prevExit.ginga_side : ''}) ` +
            `and ${current.id} (entries ${currentEntry.id}${currentEntry.ginga_side ? ':' + currentEntry.ginga_side : ''})`,
        );
      }
    }
  });
}

function parseSequencia(value: unknown, index: number): Sequencia {
  const path = `sequences[${index}]`;
  if (!isRecord(value)) fail(`${path} must be an object`);
  return {
    id: parseId(readString(value, 'id', path), `${path}.id`),
    movement_refs: readStringArray(value, 'movement_refs', path),
  };
}

export function parseRawCapoeiraUniverseJson(input: unknown): RawCapoeiraUniverseJson {
  if (!isRecord(input)) fail('capoeira universe JSON must be an object');

  const id = readString(input, 'id', 'universe');
  if (id !== 'capoeira-beta-universe') fail('universe.id must be capoeira-beta-universe');

  const poseAtomsInput = input.pose_atoms;
  const movementsInput = input.movements;
  const sequencesInput = input.sequences;
  const rhythmsInput = input.rhythms;
  const lineagesInput = input.lineages;
  if (!Array.isArray(poseAtomsInput)) fail('universe.pose_atoms must be an array');
  if (!Array.isArray(movementsInput)) fail('universe.movements must be an array');
  if (!Array.isArray(sequencesInput)) fail('universe.sequences must be an array');
  if (!Array.isArray(rhythmsInput)) fail('universe.rhythms must be an array');
  if (!Array.isArray(lineagesInput)) fail('universe.lineages must be an array');

  return {
    id,
    name: input.name,
    pose_atoms: poseAtomsInput,
    movements: movementsInput,
    sequences: sequencesInput,
    dialogues: input.dialogues,
    rhythms: rhythmsInput,
    lineages: lineagesInput,
  };
}

export function parseCapoeiraUniverseJson(input: unknown): CapoeiraUniverse {
  const raw = parseRawCapoeiraUniverseJson(input);

  const universe: CapoeiraUniverse = {
    id: 'capoeira-beta-universe',
    name: parseId(raw.name, 'universe.name'),
    pose_atoms: raw.pose_atoms.map(parseCanonicalPose),
    movements: raw.movements.map(parseMovement),
    sequences: raw.sequences.map(parseSequencia),
    dialogues: [],
    rhythms: raw.rhythms.map(parseRhythm),
    lineages: raw.lineages.map(parseLineage),
  };

  const poseMap = new Map(universe.pose_atoms.map((p) => [p.id, p]));
  universe.pose_atoms = universe.pose_atoms.map((pose, index) => {
    if (!pose.derived_from) return pose;
    const source = poseMap.get(pose.derived_from);
    if (!source) fail(`pose_atoms reference missing derived_from source ${pose.derived_from}`);
    if (source.derived_from) {
      fail(`Multi-hop derived_from is not allowed: ${pose.id} -> ${source.id} -> ${source.derived_from}`);
    }
    const resolved: CanonicalPose = {
      ...pose,
      joints: cloneJoints(source.joints),
      body: { ground_contacts: [...source.body.ground_contacts], airborne_parts: [...source.body.airborne_parts] },
      angles: { ...source.angles },
    };
    const rawPose = Option.getOrThrowWith(
      Arr.get(raw.pose_atoms, index),
      () => new MovementValidationError(`pose_atoms[${index}] vanished while resolving derived pose ${pose.id}`),
    );
    const modifiers = isRecord(rawPose) ? rawPose.modifiers : undefined;
    if (Array.isArray(modifiers)) {
      applyModifiers(resolved, modifiers);
    }
    return resolved;
  });

  assertUniverseReferences(universe);
  return universe;
}

export function parseCapoeiraUniverseJsonResult(input: unknown): DomainResult<CapoeiraUniverse> {
  return Either.try({
    try: () => parseCapoeiraUniverseJson(input),
    catch: toDomainError,
  });
}

export function resolveMovement(universe: CapoeiraUniverse, movementId: MovementId): ResolvedMovement {
  const movement = Option.getOrThrowWith(
    Arr.findFirst(universe.movements, (candidate) => candidate.id === movementId),
    () => new MovementValidationError(`missing movement ${movementId}`),
  );
  return movement.mirror_of
    ? resolveMirror(universe, movement)
    : resolveNormal(universe, movement);
}

function resolveMirror(universe: CapoeiraUniverse, movement: Movement): ResolvedMovement {
  const sourceId = Option.getOrThrowWith(
    Option.fromNullable(movement.mirror_of),
    () => new MovementValidationError(`${movement.id} is missing mirror_of`),
  );
  const source = resolveMovement(universe, sourceId);
  const pose_atoms = source.pose_atoms.map((pose) => {
    const mirrored = mirrorPose(pose);
    return { ...mirrored, label: mirrored.label.replaceAll(source.name, movement.name) };
  });
  const mirroredOrder = pose_atoms.map((p) => p.id);
  const nonEmptyMirroredOrder = NonEmpty.getOrThrowWith(
    mirroredOrder,
    () => new MovementValidationError(`${movement.id} resolved mirror has no pose atoms`),
  );
  const mirroredTransitions: Transition[] | undefined = source.transitions?.map((transition, i) => {
    const { motion, ...fields } = transition;
    return {
      ...fields,
      id: `${movement.id}_t${i}`,
      from: `${transition.from}_MIRROR`,
      to: `${transition.to}_MIRROR`,
      ...optionalPropertyFromUndefined('motion', motion ? mirrorMotion(motion) : undefined),
    };
  });
  const mirroredAnnotations = source.checkpoint_annotations?.map((annotation) => {
    const { display_motion, ...fields } = annotation;
    return {
      ...fields,
      pose: `${fields.pose}_MIRROR`,
      ...optionalPropertyFromUndefined(
        'display_motion',
        display_motion && display_motion !== 'suppress' ? mirrorMotion(display_motion) : display_motion,
      ),
    };
  });
  return {
    ...movement,
    parameters: { ...movement.parameters, direction: mirrorDirection(source.parameters.direction) },
    pose_atoms,
    pose_interface: {
      entry: NonEmpty.head(nonEmptyMirroredOrder),
      through: mirroredOrder.slice(1, -1),
      exit: NonEmpty.last(nonEmptyMirroredOrder),
    },
    weight_trajectory: deriveWeightTrajectory(mirroredTransitions),
    ...optionalPropertyFromUndefined('transitions', mirroredTransitions),
    ...optionalPropertyFromUndefined('checkpoint_annotations', mirroredAnnotations),
  };
}

function resolveNormal(universe: CapoeiraUniverse, movement: Movement): ResolvedMovement {
  const poseMap = new Map(universe.pose_atoms.map((pose) => [pose.id, pose]));
  const poseOrder = movementPoseOrder(movement);
  const pose_atoms = poseOrder.map((poseId, index) => {
    const pose = poseMap.get(poseId);
    if (!pose) fail(`${movement.id} references missing pose atom ${poseId}`);
    const annotation = movement.checkpoint_annotations?.find((a) => a.ordinal === index + 1);
    const label = annotation?.label ?? resolveLabel(pose, movement);
    const markers = resolveMovementLocalMarkers(pose.markers, annotation);
    return label === pose.label && markers === pose.markers ? pose : { ...pose, label, markers };
  });
  return { ...movement, pose_atoms, transitions: resolveTransitions(movement.id, poseOrder, movement.transitions) };
}

function resolveMovementLocalMarkers(
  poseMarkers: PoseMarker[],
  annotation?: MovementCheckpointAnnotation,
): PoseMarker[] {
  if (!annotation) return poseMarkers;
  const extra = annotation.markers;
  const needsOptional = !annotation.required && ![...poseMarkers, ...extra].some((m) => m.kind === 'optional');
  const combined = [
    ...poseMarkers,
    ...extra,
    ...(needsOptional ? [{ kind: 'optional' as const, label: 'optional' }] : []),
  ];
  return combined.length === poseMarkers.length ? poseMarkers : combined;
}

function resolveLabel(pose: CanonicalPose, movement: Movement): string {
  return pose.label.replaceAll('{kick}', movement.name);
}

function resolveTransitions(
  movementId: MovementId,
  poseOrder: readonly CanonicalPoseId[],
  authoredTransitions?: Transition[],
): Transition[] {
  return poseOrder.slice(0, -1).map((from, i) => {
    const to = Option.getOrThrowWith(
      Arr.get(poseOrder, i + 1),
      () => new MovementValidationError(`${movementId} pose order missing destination at index ${i + 1}`),
    );
    return authoredTransitions?.find((t) => t.from === from && t.to === to)
      ?? { id: `${movementId}_t${i}`, from, to };
  });
}

export function parseMovementJson(input: unknown, id: string): ResolvedMovement {
  const movement = resolveMovement(parseCapoeiraUniverseJson(input), id);
  assertResolvedTransitionPoseReferences(movement);
  return movement;
}

export function parseMovementJsonResult(input: unknown, id: string): DomainResult<ResolvedMovement> {
  return Either.try({
    try: () => parseMovementJson(input, id),
    catch: toDomainError,
  });
}
