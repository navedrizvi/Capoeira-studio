import { defineMovement } from '../defineMovement.js';

export default defineMovement({
  id: 'step_fienta_step_forward',
  name: 'Step Fienta - Step Forward',
  kind: 'reversible_pose_function',
  parameters: { direction: 'neutral', view: 'front' },
  rhythm_contract: 'beta_even_7',
  lineage_dialect: 'neutral_beta',
  aliases: ['Step Fienta - Step Forward', 'Step Fienta - Step Foward'],
  start_end_parity: 'same',
  description: {
    intent: 'A forward-moving Step Fienta variation — the same step-feint and Esquiva de Lado entry, followed by a right-leg step forward instead of stepping back.',
    family: 'evasion',
    landing_intent: 'same_side',
    aliases_extended: [
      'step fienta step forward',
      'step fienta step foward',
      'step finta step forward',
      'step feint forward',
      'fienta rasteria forward',
    ],
  },
  sequence: [
    { pose: 'GINGA_RLB', action: 'base_entry' },
    { pose: 'STEP_FIENTA', action: 'finta', transition: { momentum: 'creating' } },
    {
      pose: 'ESQUIVA_DE_LADO',
      action: 'esquiva',
      movement_ref: 'esquiva_de_lado',
      label: 'Left leg step forward',
      markers: [
        { kind: 'variation', label: 'esquiva de lado' },
        { kind: 'variation', label: 'fienta rasteria' },
      ],
      transition: { momentum: 'creating' },
    },
    {
      pose: 'STEP_FIENTA',
      action: 'recovery_step',
      label: 'right leg step forward',
      transition: { momentum: 'recovering' },
    },
    { pose: 'GINGA_RLB', action: 'base_exit', transition: { momentum: 'recovering' } },
  ],
});
