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
    { pose: 'GINGA_RLB', action: 'base_entry', pattern: { label: 'Ginga entry' } },
    { pose: 'STEP_FIENTA', action: 'finta', pattern: { label: 'Step Fienta', canonical_pose_ref: 'STEP_FIENTA' }, transition: { momentum: 'creating' } },
    { pose: 'ESQUIVA_DE_LADO', action: 'esquiva', pattern: { label: 'Esquiva de Lado', canonical_pose_ref: 'ESQUIVA_DE_LADO' }, transition: { momentum: 'creating' } },
    { pose: 'STEP_FIENTA_BACK', action: 'recovery_step', pattern: { label: 'Left leg step back', canonical_pose_ref: 'STEP_FIENTA_BACK' }, transition: { momentum: 'recovering' } },
    { pose: 'GINGA_RLB', action: 'base_exit', pattern: { label: 'Ginga exit' }, transition: { momentum: 'recovering' } },
  ],
});
