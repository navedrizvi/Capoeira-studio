import { defineMovement } from '../defineMovement.js';

export default defineMovement({
  id: 'au_de_uma_mao',
  name: 'Au de uma mao',
  kind: 'reversible_pose_function',
  parameters: { direction: 'left_to_right', view: 'front' },
  rhythm_contract: 'beta_even_7',
  lineage_dialect: 'neutral_beta',
  aliases: ['Au de uma mao'],
  start_end_parity: 'same',
  sequence: [
    { pose: 'GINGA_RLB', action: 'base_entry', stance: 'rlb', pattern: { id: 'au_de_uma_mao-p1', label: 'Ginga entry' } },
    { pose: 'AU_CP2', action: 'load', transition: { momentum: 'creating' } },
    { pose: 'AU_CP3', action: 'hand_entry', transition: { momentum: 'creating' } },
    {
      pose: 'AU_DE_UMA_MAO_CP4',
      action: 'one_hand_peak',
      pattern: { id: 'au_de_uma_mao-p2', label: 'Au de uma mao', canonical_pose_ref: 'AU_DE_UMA_MAO_CP4' },
      transition: { momentum: 'maintaining' },
    },
    { pose: 'AU_DE_UMA_MAO_CP5', action: 'one_hand_exit', transition: { momentum: 'maintaining' } },
    { pose: 'AU_CP6', action: 'recovery', transition: { momentum: 'recovering' } },
    { pose: 'GINGA_RLB', action: 'base_exit', stance: 'rlb', pattern: { id: 'au_de_uma_mao-p3', label: 'Ginga exit' }, transition: { momentum: 'recovering' } },
  ],
});
