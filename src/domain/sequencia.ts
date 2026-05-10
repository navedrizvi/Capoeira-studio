import { Array as Arr, Option } from 'effect';
import { resolveMovement } from './schema.js';
import { formatStance, sameStance } from './stance.js';
import type {
  CanonicalPose,
  CapoeiraUniverse,
  NonEmptyMovementRefs,
  ResolvedMovement,
  ResolvedSequencia,
  Sequencia,
  Stance,
} from './types.js';
import * as NonEmpty from '../fp/nonEmpty.js';

export { formatStance, sameStance } from './stance.js';

export function resolveSequencia(universe: CapoeiraUniverse, sequencia: Sequencia): ResolvedSequencia {
  const movementRefs: NonEmptyMovementRefs = NonEmpty.getOrThrowWith(
    sequencia.movement_refs,
    () => new Error(`Sequencia ${sequencia.id} must have at least one movement`),
  );
  const resolved = movementRefs.map((id) => resolveMovement(universe, id));
  validateStanceChain(sequencia.id, resolved);
  const nonEmptyMovements = NonEmpty.getOrThrowWith(
    resolved,
    () => new Error(`Sequencia ${sequencia.id} resolved with no movements`),
  );
  const firstMovement = NonEmpty.head(nonEmptyMovements);
  const lastMovement = NonEmpty.last(nonEmptyMovements);
  const firstEndpoint = movementEndpoints(firstMovement);
  const lastEndpoint = movementEndpoints(lastMovement);

  const { poseAtoms, segments } = resolved.reduce(
    (acc, movement, i) => {
      const poses = i === 0 ? movement.pose_atoms : movement.pose_atoms.slice(1);
      const startIndex = acc.poseAtoms.length > 0 ? acc.poseAtoms.length - 1 : 0;
      const newPoseAtoms = [...acc.poseAtoms, ...poses];
      return {
        poseAtoms: newPoseAtoms,
        segments: [...acc.segments, { movement_id: movement.id, start_index: startIndex, end_index: newPoseAtoms.length - 1 }],
      };
    },
    { poseAtoms: [] as CanonicalPose[], segments: [] as ResolvedSequencia['movement_segments'] },
  );

  return {
    id: sequencia.id,
    movement_refs: movementRefs,
    pose_atoms: poseAtoms,
    movement_segments: segments,
    stance_trace: resolved.map((m) => ({
      movement_id: m.id,
      entry_stance: movementEndpoints(m).entry,
      exit_stance: movementEndpoints(m).exit,
    })),
    entry_stance: firstEndpoint.entry.id,
    exit_stance: lastEndpoint.exit.id,
  };
}

function validateStanceChain(sequenciaId: string, movements: ResolvedMovement[]): void {
  for (let i = 1; i < movements.length; i++) {
    const prev = Option.getOrThrowWith(
      Arr.get(movements, i - 1),
      () => new Error(`Sequencia ${sequenciaId} missing movement at index ${i - 1}`),
    );
    const current = Option.getOrThrowWith(
      Arr.get(movements, i),
      () => new Error(`Sequencia ${sequenciaId} missing movement at index ${i}`),
    );
    const prevExit = movementEndpoints(prev).exit;
    const currentEntry = movementEndpoints(current).entry;

    if (!sameStance(prevExit, currentEntry)) {
      throw new Error(
        `Stance mismatch in sequencia ${sequenciaId} between ${prev.id} (exits ${formatStance(prevExit)}) and ${current.id} (entries ${formatStance(currentEntry)})`,
      );
    }
  }
}

function movementEndpoints(movement: ResolvedMovement): { entry: Stance; exit: Stance } {
  const nonEmptyPoses = NonEmpty.getOrThrowWith(
    movement.pose_atoms,
    () => new Error(`${movement.id} resolved with no pose atoms`),
  );
  return {
    entry: NonEmpty.head(nonEmptyPoses).stance,
    exit: NonEmpty.last(nonEmptyPoses).stance,
  };
}
