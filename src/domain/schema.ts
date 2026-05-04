import { AU_CANONICAL_ORDER, movementPoseOrder } from './au.js';
import { JOINT_NAMES } from './types.js';
import type {
  BodyPart,
  CanonicalPoseId,
  CapoeiraUniverse,
  Lineage,
  Momentum,
  Movement,
  MovementKind,
  MovementId,
  MovementParameters,
  MovementPattern,
  MovementPatternStep,
  PatternLimb,
  PoseMarker,
  PoseMarkerKind,
  CanonicalPose,
  PoseInterface,
  PoseRole,
  ResolvedMovement,
  Rhythm,
  StartEndParity,
  Transition,
  Vec3,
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
const VALID_PATTERN_LIMBS = new Set<PatternLimb>(['left_hand', 'right_hand', 'left_leg', 'right_leg']);
const VALID_START_END_PARITIES = new Set<StartEndParity>(['same', 'opposite']);
const VALID_POSE_MARKERS = new Set<PoseMarkerKind>(['optional', 'variation']);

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
      label: readOptionalString(item, 'label', markerPath),
      notes: readOptionalString(item, 'notes', markerPath),
    };
  });
}

function parsePoseId(value: string, path: string): CanonicalPoseId {
  if (value.length === 0) {
    fail(`${path} must be a non-empty pose id`);
  }
  return value;
}

function parseCanonicalPose(value: unknown, index: number): CanonicalPose {
  const path = `pose_atoms[${index}]`;
  if (!isRecord(value)) fail(`${path} must be an object`);

  const id = parsePoseId(readString(value, 'id', path), `${path}.id`);
  const roleValue = readString(value, 'role', path);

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
    id,
    label: readString(value, 'label', path),
    role: roleValue as PoseRole,
    markers: parsePoseMarkers(value.markers, `${path}.markers`),
    joints,
    body: {
      ground_contacts: parseBodyParts(bodyValue.ground_contacts, `${path}.body.ground_contacts`),
      airborne_parts: parseBodyParts(bodyValue.airborne_parts, `${path}.body.airborne_parts`),
    },
    angles: {
      rotation_degrees: readFiniteNumber(anglesValue, 'rotation_degrees', `${path}.angles`),
      notes: readOptionalString(anglesValue, 'notes', `${path}.angles`),
    },
    phase: {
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

function parsePatternLimbs(value: unknown, path: string): PatternLimb[] {
  if (!Array.isArray(value)) fail(`${path} must be an array`);
  return value.map((item, index) => {
    if (typeof item !== 'string' || !VALID_PATTERN_LIMBS.has(item as PatternLimb)) {
      fail(`${path}[${index}] must be one of left_hand, right_hand, left_leg, right_leg`);
    }
    return item as PatternLimb;
  });
}

function parseOptionalGingaSide(value: unknown, path: string): MovementPatternStep['ginga_side'] {
  if (value === undefined) return undefined;
  if (typeof value !== 'string' || !VALID_GINGA_SIDES.has(value)) {
    fail(`${path} must be left_back or right_back when present`);
  }
  return value as MovementPatternStep['ginga_side'];
}

function parseStartEndParity(value: unknown, path: string): StartEndParity {
  if (typeof value !== 'string' || !VALID_START_END_PARITIES.has(value as StartEndParity)) {
    fail(`${path} must be same or opposite`);
  }
  return value as StartEndParity;
}

function parseMovementPatternStep(value: unknown, index: number, patternPath: string): MovementPatternStep {
  const path = `${patternPath}.steps[${index}]`;
  if (!isRecord(value)) fail(`${path} must be an object`);
  return {
    id: readString(value, 'id', path),
    label: readString(value, 'label', path),
    ginga_side: parseOptionalGingaSide(value.ginga_side, `${path}.ginga_side`),
    front_limbs: parsePatternLimbs(value.front_limbs ?? [], `${path}.front_limbs`),
    back_limbs: parsePatternLimbs(value.back_limbs ?? [], `${path}.back_limbs`),
    movement_ref: value.movement_ref === undefined ? undefined : parseMovementId(value.movement_ref, `${path}.movement_ref`),
    canonical_pose_ref: value.canonical_pose_ref === undefined
      ? undefined
      : parsePoseId(readString(value, 'canonical_pose_ref', path), `${path}.canonical_pose_ref`),
    notes: readOptionalString(value, 'notes', path),
  };
}

function parseMovementPattern(value: unknown, movementPath: string): MovementPattern | undefined {
  if (value === undefined) return undefined;
  const path = `${movementPath}.pattern`;
  if (!isRecord(value)) fail(`${path} must be an object when present`);
  if (!Array.isArray(value.steps)) fail(`${path}.steps must be an array`);
  return {
    owner_aliases: readStringArray(value, 'owner_aliases', path),
    start_end_parity: parseStartEndParity(value.start_end_parity, `${path}.start_end_parity`),
    steps: value.steps.map((step, stepIndex) => parseMovementPatternStep(step, stepIndex, path)),
    notes: readOptionalString(value, 'notes', path),
  };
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
    description: readOptionalString(value, 'description', path),
    momentum: parseMomentum(value.momentum, `${path}.momentum`),
    rhythm_count: rhythmCount === undefined ? undefined : (rhythmCount as number | null),
  };
}

function parseMovement(value: unknown, index: number): Movement {
  const path = `movements[${index}]`;
  if (!isRecord(value)) fail(`${path} must be an object`);
  if ('canonical_poses' in value) fail(`${path}.canonical_poses is not allowed; reference top-level pose_atoms`);

  const kind = parseMovementKind(value.kind, `${path}.kind`);

  const inverseValue = value.inverse;
  if (kind === 'reversible_pose_function' && !isRecord(inverseValue)) {
    fail(`${path}.inverse must be an object for reversible_pose_function`);
  }
  if (inverseValue !== undefined && !isRecord(inverseValue)) fail(`${path}.inverse must be an object when present`);

  if (!Array.isArray(value.transitions)) fail(`${path}.transitions must be an array`);

  return {
    id: parseMovementId(value.id, `${path}.id`),
    name: readString(value, 'name', path),
    kind,
    parameters: parseParameters(value.parameters, `${path}.parameters`),
    pose_interface: parsePoseInterface(value.pose_interface, `${path}.pose_interface`),
    inverse: inverseValue === undefined
      ? undefined
      : {
          id: readString(inverseValue, 'id', `${path}.inverse`),
          pose_interface: parsePoseInterface(inverseValue.pose_interface, `${path}.inverse.pose_interface`),
        },
    rhythm_contract: parseId(value.rhythm_contract, `${path}.rhythm_contract`),
    lineage_dialect: parseId(value.lineage_dialect, `${path}.lineage_dialect`),
    transitions: value.transitions.map((transition, transitionIndex) => parseTransition(transition, transitionIndex, path)),
    pattern: parseMovementPattern(value.pattern, path),
  };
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

export function assertTransitions(movement: ResolvedMovement): void {
  assertMovementTransitionChain(movement, 'au');
}

function assertMovementTransitionChain(movement: Movement | ResolvedMovement, path: string): void {
  const poseOrder = movementPoseOrder(movement);
  const expectedTransitionCount = Math.max(poseOrder.length - 1, 0);
  if (movement.transitions.length !== expectedTransitionCount) {
    fail(`${path} must contain exactly ${expectedTransitionCount} transitions`);
  }

  movement.transitions.forEach((transition, index) => {
    const expectedFrom = poseOrder[index];
    const expectedTo = poseOrder[index + 1];
    if (transition.from !== expectedFrom || transition.to !== expectedTo) {
      fail(`${path}.transitions[${index}] must connect ${expectedFrom} to ${expectedTo}`);
    }
  });
}

function assertResolvedTransitionPoseReferences(movement: ResolvedMovement): void {
  const poseIds = new Set(movement.pose_atoms.map((pose) => pose.id));
  movement.transitions.forEach((transition) => {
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
  assertUniqueIds(universe.rhythms, 'universe.rhythms');
  assertUniqueIds(universe.lineages, 'universe.lineages');

  const poseIds = new Set(universe.pose_atoms.map((pose) => pose.id));
  const movementIds = new Set(universe.movements.map((movement) => movement.id));
  const rhythmIds = new Set(universe.rhythms.map((rhythm) => rhythm.id));
  const lineageIds = new Set(universe.lineages.map((lineage) => lineage.id));

  universe.movements.forEach((movement, index) => {
    const path = `movements[${index}]`;
    assertPoseInterfaceReferences(movement.pose_interface, poseIds, `${path}.pose_interface`);
    if (movement.kind === 'cyclic_oscillation' && movement.pose_interface.entry !== movement.pose_interface.exit) {
      fail(`${path}.pose_interface.exit must equal entry for cyclic_oscillation`);
    }
    if (movement.inverse) {
      assertPoseInterfaceReferences(movement.inverse.pose_interface, poseIds, `${path}.inverse.pose_interface`);
    }
    if (!rhythmIds.has(movement.rhythm_contract)) {
      fail(`${path}.rhythm_contract references missing rhythm ${movement.rhythm_contract}`);
    }
    if (!lineageIds.has(movement.lineage_dialect)) {
      fail(`${path}.lineage_dialect references missing lineage ${movement.lineage_dialect}`);
    }
    movement.transitions.forEach((transition, transitionIndex) => {
      if (!poseIds.has(transition.from)) {
        fail(`${path}.transitions[${transitionIndex}].from references missing pose atom ${transition.from}`);
      }
      if (!poseIds.has(transition.to)) {
        fail(`${path}.transitions[${transitionIndex}].to references missing pose atom ${transition.to}`);
      }
    });
    assertMovementTransitionChain(movement, path);
    movement.pattern?.steps.forEach((step, stepIndex) => {
      if (step.movement_ref && !movementIds.has(step.movement_ref)) {
        fail(`${path}.pattern.steps[${stepIndex}].movement_ref references missing movement ${step.movement_ref}`);
      }
      if (step.canonical_pose_ref && !poseIds.has(step.canonical_pose_ref)) {
        fail(`${path}.pattern.steps[${stepIndex}].canonical_pose_ref references missing pose atom ${step.canonical_pose_ref}`);
      }
    });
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
    id,
    name: readString(input, 'name', 'universe'),
    pose_atoms: input.pose_atoms.map(parseCanonicalPose),
    movements: input.movements.map(parseMovement),
    sequences: [],
    dialogues: [],
    rhythms: input.rhythms.map(parseRhythm),
    lineages: input.lineages.map(parseLineage),
  };

  assertUniverseReferences(universe);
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
  return resolved;
}

export function parseMovementJson(input: unknown, id: string = "au"): ResolvedMovement {
  const movement = resolveMovement(parseCapoeiraUniverseJson(input), id);
  if (id === "au") assertAuCanonicalOrder(movement);
  if (id === "au") assertTransitions(movement);
  assertResolvedTransitionPoseReferences(movement);
  return movement;
}
