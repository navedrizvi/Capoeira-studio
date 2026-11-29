import { defineMovement } from '../defineMovement.js';
import type { MovementCheckpoint } from '../types.js';

const martelo = {
  kind: 'reversible_pose_function',
  parameters: { direction: 'neutral', view: 'front' },
  rhythm_contract: 'beta_even_7',
  lineage_dialect: 'neutral_beta',
} as const;

const setup: MovementCheckpoint[] = [
  { pose: 'GINGA_RLB', action: 'base_entry', display_motion: 'suppress' },
  { pose: 'PARALELA', action: 'paralela', label: 'Parallel base', transition: { momentum: 'creating' } },
];

function kickCheckpoints(side: 'LEFT' | 'RIGHT'): MovementCheckpoint[] {
  const kicksLeft = side === 'LEFT';
  const arc = {
    kind: 'limb_arc', limb: kicksLeft ? 'left_leg' : 'right_leg',
    direction: kicksLeft ? 'clockwise' : 'counter_clockwise', arc_position: 90,
  } as const;
  return [
    {
      pose: `MARTELO_${side}_LIFT`, action: 'lift', label: 'Lift the knee',
      transition: { momentum: 'creating' },
    },
    {
      pose: `MARTELO_${side}_CHAMBER`, action: 'chamber', label: 'Turn side-on',
      display_motion: 'suppress', transition: { momentum: 'creating' },
    },
    {
      pose: `MARTELO_${side}_IMPACT`, action: 'impact', label: 'Impact',
      transition: { momentum: 'maintaining', motion: arc },
      display_motion: arc,
    },
  ];
}

const frontLeg = [...setup, ...kickCheckpoints('LEFT')];
const backLeg = [...setup, ...kickCheckpoints('RIGHT')];

const landInParalela: MovementCheckpoint = {
  pose: 'PARALELA', action: 'recovery', label: 'Land in paralela', transition: { momentum: 'recovering' },
};

const leftBackExit: MovementCheckpoint = {
  pose: 'GINGA_LLB', action: 'base_exit', display_motion: 'suppress', transition: { momentum: 'recovering' },
};
const rightBackExit: MovementCheckpoint = { ...leftBackExit, pose: 'GINGA_RLB' };

export const marteloFrontSideways = defineMovement({
  ...martelo,
  id: 'martelo_front_sideways',
  name: 'Martelo - front leg - land in paralela',
  start_end_parity: 'opposite',
  description: {
    intent: 'Bring the rear foot in to support the original front leg. Land in paralela before sending the kicking leg back into ginga.',
    family: 'martelo',
    landing_intent: 'paralela',
  },
  sequence: [...frontLeg, landInParalela, leftBackExit],
});

export const marteloFrontBack = defineMovement({
  ...martelo,
  id: 'martelo_front_back',
  name: 'Martelo - front leg - land back',
  start_end_parity: 'opposite',
  description: {
    intent: 'Bring the rear foot in to support the original front leg, then land with the kicking leg behind it.',
    family: 'martelo',
    landing_intent: 'opposite_side',
  },
  sequence: [...frontLeg, leftBackExit],
});

export const marteloBackSideways = defineMovement({
  ...martelo,
  id: 'martelo_back_sideways',
  name: 'Martelo - back leg - land in paralela',
  start_end_parity: 'same',
  description: {
    intent: 'Use the front foot for support. Land in paralela before returning the kicking leg to the back of ginga.',
    family: 'martelo',
    landing_intent: 'paralela',
  },
  sequence: [...backLeg, landInParalela, rightBackExit],
});

export const marteloBackBack = defineMovement({
  ...martelo,
  id: 'martelo_back_back',
  name: 'Martelo - back leg - land back',
  start_end_parity: 'same',
  description: {
    intent: 'Use the front foot for support and return the original rear leg to the back of ginga.',
    family: 'martelo',
    landing_intent: 'same_side',
  },
  sequence: [...backLeg, rightBackExit],
});
