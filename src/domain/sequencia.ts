import { resolveMovement } from './schema.js';
import type { CapoeiraUniverse, Sequencia, ResolvedSequencia, CanonicalPose, Stance } from './types.js';

export function resolveSequencia(universe: CapoeiraUniverse, sequencia: Sequencia): ResolvedSequencia {
  if (sequencia.movement_refs.length === 0) {
    throw new Error(`Sequencia ${sequencia.id} must have at least one movement`);
  }

  const resolvedMovements = sequencia.movement_refs.map((id) => resolveMovement(universe, id));

  const poseAtoms: CanonicalPose[] = [];
  const movementSegments: ResolvedSequencia['movement_segments'] = [];
  const stanceTrace: ResolvedSequencia['stance_trace'] = [];

  for (let i = 0; i < resolvedMovements.length; i++) {
    const current = resolvedMovements[i];
    
    // Validate stance connection
    if (i > 0) {
      const prev = resolvedMovements[i - 1];
      const prevExitPose = prev.pose_atoms[prev.pose_atoms.length - 1];
      const currentEntryPose = current.pose_atoms[0];

      const prevStance = prevExitPose.stance;
      const currentStance = currentEntryPose.stance;

      if (!sameStance(prevStance, currentStance)) {
        throw new Error(
          `Stance mismatch in sequencia ${sequencia.id} between ${prev.id} (exits ${formatStance(prevStance)}) and ${current.id} (entries ${formatStance(currentStance)})`
        );
      }
    }

    // Shared boundary: connector pose is both prev.end_index and current.start_index.
    const startIndex = poseAtoms.length > 0 ? poseAtoms.length - 1 : 0;
    
    // Add poses, skipping the first one if it's a duplicate of the previous exit
    const posesToAdd = i === 0 ? current.pose_atoms : current.pose_atoms.slice(1);
    poseAtoms.push(...posesToAdd);

    movementSegments.push({
      movement_id: current.id,
      start_index: startIndex,
      end_index: poseAtoms.length - 1,
    });
    stanceTrace.push({
      movement_id: current.id,
      entry_stance: current.pose_atoms[0].stance,
      exit_stance: current.pose_atoms[current.pose_atoms.length - 1].stance,
    });
  }

  return {
    id: sequencia.id,
    movement_refs: sequencia.movement_refs,
    pose_atoms: poseAtoms,
    movement_segments: movementSegments,
    stance_trace: stanceTrace,
    entry_stance: resolvedMovements[0].pose_atoms[0].stance.id,
    exit_stance: resolvedMovements[resolvedMovements.length - 1].pose_atoms[resolvedMovements[resolvedMovements.length - 1].pose_atoms.length - 1].stance.id,
  };
}

function sameStance(a: Stance, b: Stance): boolean {
  return a.id === b.id && a.ginga_side === b.ginga_side;
}

function formatStance(stance: Stance): string {
  return stance.ginga_side ? `${stance.id}:${stance.ginga_side}` : stance.id;
}
