import { defineMovement } from '../defineMovement.js';

export default defineMovement({
  id: 'au_sem_mao',
  name: 'Au sem mao',
  kind: 'reversible_pose_function',
  parameters: { direction: 'left_to_right', view: 'front' },
  rhythm_contract: 'beta_even_7',
  lineage_dialect: 'neutral_beta',
  aliases: ['Au sem mao'],
  start_end_parity: 'same',
  sequence: [
    { pose: 'GINGA_RLB', action: 'base_entry', stance: 'rlb', pattern: { id: 'au_sem_mao-p1', label: 'Ginga entry' } },
    { pose: 'AU_CP2', action: 'load', transition: { momentum: 'creating' } },
    { pose: 'AU_SEM_MAO_CP3', action: 'aerial_entry', transition: { momentum: 'creating' } },
    {
      pose: 'AU_SEM_MAO_CP4',
      action: 'aerial_peak',
      pattern: { id: 'au_sem_mao-p2', label: 'Au sem mao', canonical_pose_ref: 'AU_SEM_MAO_CP4' },
      transition: { momentum: 'maintaining' },
    },
    { pose: 'AU_SEM_MAO_CP5', action: 'aerial_exit', transition: { momentum: 'maintaining' } },
    { pose: 'AU_CP6', action: 'recovery', transition: { momentum: 'recovering' } },
    { pose: 'GINGA_RLB', action: 'base_exit', stance: 'rlb', pattern: { id: 'au_sem_mao-p3', label: 'Ginga exit' }, transition: { momentum: 'recovering' } },
  ],
});
