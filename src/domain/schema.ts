import { mirrorPose } from './mirror.js';
import { JOINT_NAMES } from './types.js';
import type {
  BodyPart,
  CanonicalPoseId,
  CapoeiraUniverse,
  Lineage,
  Momentum,
  Movement,
  MovementKind,
  MovementAction,
  MovementCheckpointAnnotation,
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
  Stance,
  StanceId,
  GingaSide,
  Sequencia,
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
const VALID_STANCE_IDS = new Set<StanceId>(['rlb', 'llb', 'cocorinha', 'esquiva_lado', 'transient']);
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
  constructor(message: string) {
    super(message);
    this.name = 'MovementValidationError';
  }
}

function fail(message: string): never {
  throw new MovementValidationError(message);
}

export function movementPoseOrder(movement: Movement): CanonicalPoseId[] {
  return [movement.pose_interface.entry, ...movement.pose_interface.through, movement.pose_interface.exit];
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
  return { id, ginga_side };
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
    : ({} as any);

  const bodyValue = value.body;
  if (!derivedFrom && !isRecord(bodyValue)) fail(`${path}.body must be an object`);

  const anglesValue = value.angles;
  if (!derivedFrom && !isRecord(anglesValue)) fail(`${path}.angles must be an object`);

  const phaseValue = value.phase;
  if (!isRecord(phaseValue)) fail(`${path}.phase must be an object`);

  return {
    id,
    derived_from: derivedFrom,
    label: readString(value, 'label', path),
    role,
    markers: parsePoseMarkers(value.markers, `${path}.markers`),
    stance: parseStance(value.stance, `${path}.stance`),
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
          notes: readOptionalString(anglesValue, 'notes', `${path}.angles`),
        }
      : { rotation_degrees: 0 },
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
    movement_ref: value.movement_ref === undefined ? undefined : parseMovementId(value.movement_ref, `${path}.movement_ref`),
    label: readOptionalString(value, 'label', path),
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
    mirror_of: mirrorOf,
    inverse: inverseValue === undefined
      ? undefined
      : {
          id: readString(inverseValue, 'id', `${path}.inverse`),
          pose_interface: parsePoseInterface(inverseValue.pose_interface, `${path}.inverse.pose_interface`),
        },
    rhythm_contract: parseId(value.rhythm_contract, `${path}.rhythm_contract`),
    lineage_dialect: parseId(value.lineage_dialect, `${path}.lineage_dialect`),
    transitions,
    pattern: parseMovementPattern(value.pattern, path),
    checkpoint_annotations,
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

function assertMovementTransitionChain(movement: Movement | ResolvedMovement, path: string): void {
  if (!movement.transitions) return;
  const poseOrder = movementPoseOrder(movement);
  const adjacentPairs = new Set<string>();
  for (let index = 0; index < poseOrder.length - 1; index += 1) {
    adjacentPairs.add(`${poseOrder[index]}->${poseOrder[index + 1]}`);
  }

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
      const source = universe.movements.find((candidate) => candidate.id === movement.mirror_of);
      if (source?.mirror_of) {
        fail(`${path}.mirror_of cannot reference another mirrored movement`);
      }
      if (movement.inverse) {
        fail(`${path}.inverse is not allowed on a mirrored movement; the inverse is derived from the source`);
      }
      if (source && movement.parameters.direction !== mirrorDirection(source.parameters.direction)) {
        fail(`${path}.parameters.direction must mirror ${movement.mirror_of} direction`);
      }
    } else {
      assertPoseInterfaceReferences(movement.pose_interface, poseIds, `${path}.pose_interface`);
    }

    if (!movement.mirror_of && movement.pattern?.start_end_parity) {
      const entryPose = poseMap.get(movement.pose_interface.entry);
      const exitPose = poseMap.get(movement.pose_interface.exit);
      if (entryPose && exitPose) {
        const sameStance =
          entryPose.stance.id === exitPose.stance.id && entryPose.stance.ginga_side === exitPose.stance.ginga_side;
        if (movement.pattern.start_end_parity === 'same' && !sameStance) {
          fail(`${path}.pattern.start_end_parity is 'same' but entry/exit stances differ`);
        }
        if (movement.pattern.start_end_parity === 'opposite' && sameStance) {
          fail(`${path}.pattern.start_end_parity is 'opposite' but entry/exit stances are the same`);
        }
      }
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
    movement.pattern?.steps.forEach((step, stepIndex) => {
      if (step.movement_ref && !movementIds.has(step.movement_ref)) {
        fail(`${path}.pattern.steps[${stepIndex}].movement_ref references missing movement ${step.movement_ref}`);
      }
      if (step.canonical_pose_ref && !poseIds.has(step.canonical_pose_ref)) {
        fail(`${path}.pattern.steps[${stepIndex}].canonical_pose_ref references missing pose atom ${step.canonical_pose_ref}`);
      }
    });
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
      const prev = resolveMovement(universe, sequencia.movement_refs[i - 1]);
      const current = resolveMovement(universe, sequencia.movement_refs[i]);
      const prevExit = prev.pose_atoms[prev.pose_atoms.length - 1].stance;
      const currentEntry = current.pose_atoms[0].stance;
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

export function parseCapoeiraUniverseJson(input: unknown): CapoeiraUniverse {
  if (!isRecord(input)) fail('capoeira universe JSON must be an object');

  const id = readString(input, 'id', 'universe');
  if (id !== 'capoeira-beta-universe') fail('universe.id must be capoeira-beta-universe');

  if (!Array.isArray(input.pose_atoms)) fail('universe.pose_atoms must be an array');
  if (!Array.isArray(input.movements)) fail('universe.movements must be an array');
  if (!Array.isArray(input.sequences)) fail('universe.sequences must be an array');
  if (!Array.isArray(input.rhythms)) fail('universe.rhythms must be an array');
  if (!Array.isArray(input.lineages)) fail('universe.lineages must be an array');

  const universe: CapoeiraUniverse = {
    id,
    name: readString(input, 'name', 'universe'),
    pose_atoms: input.pose_atoms.map(parseCanonicalPose),
    movements: input.movements.map(parseMovement),
    sequences: input.sequences.map(parseSequencia),
    dialogues: [],
    rhythms: input.rhythms.map(parseRhythm),
    lineages: input.lineages.map(parseLineage),
  };

  const poseMap = new Map(universe.pose_atoms.map((p) => [p.id, p]));
  for (const pose of universe.pose_atoms) {
    if (pose.derived_from) {
      const source = poseMap.get(pose.derived_from);
      if (!source) fail(`pose_atoms reference missing derived_from source ${pose.derived_from}`);
      if (source.derived_from) {
        fail(`Multi-hop derived_from is not allowed: ${pose.id} -> ${source.id} -> ${source.derived_from}`);
      }
      pose.joints = cloneJoints(source.joints);
      pose.body = {
        ground_contacts: [...source.body.ground_contacts],
        airborne_parts: [...source.body.airborne_parts],
      };
      pose.angles = { ...source.angles };
    }
  }

  assertUniverseReferences(universe);
  return universe;
}

export function resolveMovement(universe: CapoeiraUniverse, movementId: MovementId): ResolvedMovement {
  const movement = universe.movements.find((candidate) => candidate.id === movementId);
  if (!movement) fail(`missing movement ${movementId}`);

  if (movement.mirror_of) {
    const source = resolveMovement(universe, movement.mirror_of);
    const pose_atoms = source.pose_atoms.map((pose) => {
      const mirroredPose = mirrorPose(pose);
      return {
        ...mirroredPose,
        label: mirroredPose.label.replaceAll(source.name, movement.name),
      };
    });
    const mirroredPoseOrder = pose_atoms.map((pose) => pose.id);
    const transitions = source.transitions?.map((transition, index) => ({
      ...transition,
      id: `${movement.id}_t${index}`,
      from: `${transition.from}_MIRROR`,
      to: `${transition.to}_MIRROR`,
    }));
    return {
      ...movement,
      parameters: {
        ...movement.parameters,
        direction: mirrorDirection(source.parameters.direction),
      },
      pose_atoms,
      pose_interface: {
        entry: mirroredPoseOrder[0],
        through: mirroredPoseOrder.slice(1, -1),
        exit: mirroredPoseOrder[mirroredPoseOrder.length - 1],
      },
      transitions,
    };
  }

  const poseMap = new Map(universe.pose_atoms.map((pose) => [pose.id, pose]));
  const poseOrder = movementPoseOrder(movement);
  const pose_atoms = poseOrder.map((poseId, index) => {
    const pose = poseMap.get(poseId);
    if (!pose) fail(`${movement.id} references missing pose atom ${poseId}`);
    const annotation = movement.checkpoint_annotations?.find((candidate) => candidate.ordinal === index + 1);
    const label = annotation?.label ?? resolveLabel(pose, movement);
    const markers = resolveMovementLocalMarkers(pose.markers, annotation);
    return label === pose.label && markers === pose.markers ? pose : { ...pose, label, markers };
  });

  const transitions = resolveTransitions(movement.id, poseOrder, movement.transitions);

  const resolved = { ...movement, pose_atoms, transitions };
  return resolved;
}

function resolveMovementLocalMarkers(
  poseMarkers: PoseMarker[],
  annotation?: MovementCheckpointAnnotation,
): PoseMarker[] {
  if (!annotation) return poseMarkers;
  const markers = [...poseMarkers, ...annotation.markers];
  if (!annotation.required && !markers.some((marker) => marker.kind === 'optional')) {
    markers.push({ kind: 'optional', label: 'optional' });
  }
  return markers.length === poseMarkers.length ? poseMarkers : markers;
}

function resolveLabel(pose: CanonicalPose, movement: Movement): string {
  return pose.label.replaceAll('{kick}', movement.name);
}

function resolveTransitions(
  movementId: MovementId,
  poseOrder: CanonicalPoseId[],
  authoredTransitions?: Transition[],
): Transition[] {
  const transitions: Transition[] = [];
  for (let i = 0; i < poseOrder.length - 1; i++) {
    const from = poseOrder[i];
    const to = poseOrder[i + 1];
    const authored = authoredTransitions?.find((transition) => transition.from === from && transition.to === to);
    transitions.push(
      authored ?? {
        id: `${movementId}_t${i}`,
        from,
        to,
      },
    );
  }
  return transitions;
}

function mirrorDirection(direction: MovementParameters['direction']): MovementParameters['direction'] {
  if (direction === 'left_to_right') return 'right_to_left';
  if (direction === 'right_to_left') return 'left_to_right';
  return 'neutral';
}

export function parseMovementJson(input: unknown, id: string): ResolvedMovement {
  const movement = resolveMovement(parseCapoeiraUniverseJson(input), id);
  assertResolvedTransitionPoseReferences(movement);
  return movement;
}
