import { Option } from 'effect';
import type { MotionAnnotation, Transition, WeightTrajectory } from './types.js';
import { assertNever } from '../fp/exhaustive.js';

type MotionRun = {
  startIndex: number;
  motion: MotionAnnotation;
};

type TrajectoryState = {
  lateralSum: number;
  spinSum: number;
  phases: WeightTrajectory['phases'];
  run: Option.Option<MotionRun>;
};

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

  const initialState: TrajectoryState = {
    lateralSum: 0,
    spinSum: 0,
    phases: [],
    run: Option.none(),
  };

  const state = transitions.reduce((current, transition, index) => {
    const motion = transition.motion;
    if (!motion) {
      return flushRun(current, index - 1);
    }

    const tallied = tallyMotion(current, motion);
    if (Option.isSome(tallied.run) && motionsMatch(tallied.run.value.motion, motion)) {
      return tallied;
    }
    return {
      ...flushRun(tallied, index - 1),
      run: Option.some({ startIndex: index, motion }),
    };
  }, initialState);

  const finalState = flushRun(state, transitions.length - 1);

  return {
    net_lateral: finalState.lateralSum > 0 ? 'right' : finalState.lateralSum < 0 ? 'left' : 'neutral',
    net_spin: finalState.spinSum > 0 ? 'clockwise' : finalState.spinSum < 0 ? 'counter_clockwise' : 'none',
    phases: finalState.phases,
  };
}

function flushRun(state: TrajectoryState, endIndex: number): TrajectoryState {
  return Option.match(state.run, {
    onNone: () => state,
    onSome: ({ startIndex, motion }) => ({
      ...state,
      phases: [
        ...state.phases,
        {
          from_ordinal: startIndex + 1,
          to_ordinal: endIndex + 2, // to-pose of transition at endIndex is CP index endIndex+1 -> ordinal endIndex+2
          motion,
        },
      ],
      run: Option.none(),
    }),
  });
}

function tallyMotion(state: TrajectoryState, motion: MotionAnnotation): TrajectoryState {
  if (motion.kind === 'lateral') {
    return { ...state, lateralSum: state.lateralSum + (motion.direction === 'right' ? 1 : -1) };
  }
  if (motion.kind === 'spin') {
    return { ...state, spinSum: state.spinSum + (motion.direction === 'clockwise' ? 1 : -1) };
  }
  return state;
}

function motionsMatch(a: MotionAnnotation, b: MotionAnnotation): boolean {
  return motionSignature(a) === motionSignature(b);
}

function motionSignature(motion: MotionAnnotation): string {
  switch (motion.kind) {
    case 'lateral':
      return `${motion.kind}:${motion.direction}`;
    case 'spin':
      return `${motion.kind}:${motion.direction}`;
    case 'limb_arc':
      return `${motion.kind}:${motion.limb}:${motion.direction}`;
    case 'linear':
      return `${motion.kind}:${motion.angle_degrees}:${motion.limb ?? 'body'}`;
    default:
      return assertNever(motion);
  }
}
