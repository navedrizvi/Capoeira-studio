import { defineMovement } from '../defineMovement.js';

export default defineMovement({
  id: 'queixada',
  name: 'Queixada',
  kind: 'reversible_pose_function',
  parameters: { direction: 'left_to_right', view: 'front' },
  rhythm_contract: 'beta_even_7',
  lineage_dialect: 'neutral_beta',
  aliases: ['quesada', 'Quesada'],
  start_end_parity: 'opposite',
  description: {
    intent: 'A horizontal arc kick — the kicking leg sweeps outward in a wide arc after a cross-step and load, landing on the opposite ginga side.',
    family: 'queixada',
    landing_intent: 'opposite_side',
    aliases_extended: ['queixada', 'quesada', 'outside crescent kick'],
  },
  sequence: [
    { pose: 'GINGA_RLB', action: 'base_entry', pattern: { label: 'Right back' } },
    {
      pose: 'ESQUIVA_DE_LADO',
      action: 'esquiva',
      movement_ref: 'esquiva_de_lado',
      pattern: { label: 'Esquiva de Lado', movement_ref: 'esquiva_de_lado' },
      transition: { momentum: 'creating' },
    },
    { pose: 'Q_CP3', action: 'cross_step', transition: { momentum: 'maintaining' } },
    { pose: 'Q_LOAD', action: 'load', transition: { momentum: 'maintaining' } },
    { pose: 'Q_IMPACT', action: 'impact', transition: { momentum: 'maintaining' } },
    {
      pose: 'Q_CP4',
      action: 'arc_peak',
      pattern: { label: 'Kick arc', canonical_pose_ref: 'Q_CP4' },
      transition: { momentum: 'maintaining' },
    },
    { pose: 'GINGA_LLB', action: 'base_exit', pattern: { label: 'Left back' }, transition: { momentum: 'recovering' } },
  ],
});
