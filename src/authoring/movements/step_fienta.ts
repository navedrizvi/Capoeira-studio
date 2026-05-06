import { defineMovement } from '../defineMovement.js';

export default defineMovement({
  id: 'step_fienta',
  name: 'Step Fienta',
  kind: 'reversible_pose_function',
  parameters: { direction: 'neutral', view: 'front' },
  rhythm_contract: 'beta_even_7',
  lineage_dialect: 'neutral_beta',
  aliases: ['Step Fienta'],
  start_end_parity: 'same',
  description: {
    intent: 'A step-feint evasion — a forward step with a body feint that draws the opponent\'s attack, followed by a lateral dodge and recovery.',
    family: 'evasion',
    landing_intent: 'same_side',
    aliases_extended: ['step fienta', 'step finta', 'step feint', 'fienta'],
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
    { pose: 'STEP_FIENTA_BACK', action: 'recovery_step', transition: { momentum: 'recovering' } },
    { pose: 'GINGA_RLB', action: 'base_exit', transition: { momentum: 'recovering' } },
  ],
});
