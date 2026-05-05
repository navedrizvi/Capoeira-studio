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
  sequence: [
    { pose: 'GINGA_RLB', action: 'base_entry', stance: 'rlb', pattern: { id: 'q-p1', label: 'Right back' } },
    {
      pose: 'ESQUIVA_DE_LADO',
      action: 'esquiva',
      movement_ref: 'esquiva_de_lado',
      pattern: { id: 'q-p2', label: 'Esquiva de Lado', movement_ref: 'esquiva_de_lado' },
      transition: { momentum: 'creating' },
    },
    { pose: 'Q_CP3', action: 'cross_step', transition: { momentum: 'maintaining' } },
    { pose: 'Q_LOAD', action: 'load', transition: { momentum: 'maintaining' } },
    { pose: 'Q_IMPACT', action: 'impact', transition: { momentum: 'maintaining' } },
    {
      pose: 'Q_CP4',
      action: 'arc_peak',
      pattern: { id: 'q-p3', label: 'Kick arc', canonical_pose_ref: 'Q_CP4' },
      transition: { momentum: 'maintaining' },
    },
    { pose: 'GINGA_LLB', action: 'base_exit', stance: 'llb', pattern: { id: 'q-p4', label: 'Left back' }, transition: { momentum: 'recovering' } },
  ],
});
