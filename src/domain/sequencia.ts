import { resolveMovement } from './schema.js';
import type { CanonicalPose, CapoeiraUniverse, ResolvedMovement, ResolvedSequencia, Sequencia, Stance } from './types.js';

export function resolveSequencia(universe: CapoeiraUniverse, sequencia: Sequencia): ResolvedSequencia {
  if (sequencia.movement_refs.length === 0) {
    throw new Error(`Sequencia ${sequencia.id} must have at least one movement`);
  }

  const resolved = sequencia.movement_refs.map((id) => resolveMovement(universe, id));
  validateStanceChain(sequencia.id, resolved);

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
    movement_refs: sequencia.movement_refs,
    pose_atoms: poseAtoms,
    movement_segments: segments,
    stance_trace: resolved.map((m) => ({
      movement_id: m.id,
      entry_stance: m.pose_atoms[0].stance,
      exit_stance: m.pose_atoms[m.pose_atoms.length - 1].stance,
    })),
    entry_stance: resolved[0].pose_atoms[0].stance.id,
    exit_stance: resolved[resolved.length - 1].pose_atoms[resolved[resolved.length - 1].pose_atoms.length - 1].stance.id,
  };
}

function validateStanceChain(sequenciaId: string, movements: ResolvedMovement[]): void {
  for (let i = 1; i < movements.length; i++) {
    const prev = movements[i - 1];
    const current = movements[i];
    const prevExit = prev.pose_atoms[prev.pose_atoms.length - 1].stance;
    const currentEntry = current.pose_atoms[0].stance;

    if (!sameStance(prevExit, currentEntry)) {
      throw new Error(
        `Stance mismatch in sequencia ${sequenciaId} between ${prev.id} (exits ${formatStance(prevExit)}) and ${current.id} (entries ${formatStance(currentEntry)})`,
      );
    }
  }
}

export function sameStance(a: Stance, b: Stance): boolean {
  return a.id === b.id && a.ginga_side === b.ginga_side;
}

export function formatStance(stance: Stance): string {
  return stance.ginga_side ? `${stance.id}:${stance.ginga_side}` : stance.id;
}
