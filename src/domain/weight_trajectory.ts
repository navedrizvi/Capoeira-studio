import type { MotionAnnotation, Transition, WeightTrajectory } from './types.js';

/**
 * Derive a movement-level weight trajectory from its compiled transitions.
 *
 * Invariants:
 * - Pure function. Same input → same output.
 * - Never authored; only derived.
 * - If no transitions carry motion, returns `{ net_lateral: 'neutral', net_spin: 'none', phases: [] }`.
 *
 * Ordinals in `phases` are 1-based CP numbers. `from_ordinal` = index of the
 * `from` pose of the first transition in the phase + 1. `to_ordinal` = index
 * of the `to` pose of the last transition in the phase + 1.
 */
export function deriveWeightTrajectory(transitions: Transition[] | undefined): WeightTrajectory {
  const empty: WeightTrajectory = { net_lateral: 'neutral', net_spin: 'none', phases: [] };
  if (!transitions || transitions.length === 0) return empty;

  let lateralSum = 0;
  let spinSum = 0;
  const phases: WeightTrajectory['phases'] = [];

  let runStart: number | null = null; // 0-based transition index at which the current run starts
  let runMotion: MotionAnnotation | null = null;

  const flushRun = (endIndex: number): void => {
    if (runStart === null || runMotion === null) return;
    phases.push({
      from_ordinal: runStart + 1,
      to_ordinal: endIndex + 2, // to-pose of transition at endIndex is CP index endIndex+1 → ordinal endIndex+2
      motion: runMotion,
    });
    runStart = null;
    runMotion = null;
  };

  transitions.forEach((transition, index) => {
    const motion = transition.motion;
    if (!motion) {
      flushRun(index - 1);
      return;
    }
    // Tally nets.
    if (motion.kind === 'lateral') {
      lateralSum += motion.direction === 'right' ? 1 : -1;
    } else if (motion.kind === 'spin') {
      spinSum += motion.direction === 'clockwise' ? 1 : -1;
    }
    // Extend or start a run.
    if (runMotion && motionsMatch(runMotion, motion)) {
      // continue
    } else {
      flushRun(index - 1);
      runStart = index;
      runMotion = motion;
    }
  });
  flushRun(transitions.length - 1);

  return {
    net_lateral: lateralSum > 0 ? 'right' : lateralSum < 0 ? 'left' : 'neutral',
    net_spin: spinSum > 0 ? 'clockwise' : spinSum < 0 ? 'counter_clockwise' : 'none',
    phases,
  };
}

function motionsMatch(a: MotionAnnotation, b: MotionAnnotation): boolean {
  if (a.kind !== b.kind) return false;
  if (a.kind === 'limb_arc' && b.kind === 'limb_arc') {
    return a.limb === b.limb && a.direction === b.direction;
  }
  if (a.kind === 'linear' && b.kind === 'linear') {
    return a.angle_degrees === b.angle_degrees && a.limb === b.limb;
  }
  return (a as { direction: string }).direction === (b as { direction: string }).direction;
}
