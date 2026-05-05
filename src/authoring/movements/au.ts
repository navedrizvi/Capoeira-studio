import { defineMovement } from '../defineMovement.js';

export default defineMovement({
  id: 'au',
  name: 'Au',
  kind: 'reversible_pose_function',
  parameters: { direction: 'left_to_right', view: 'front' },
  rhythm_contract: 'beta_even_7',
  lineage_dialect: 'neutral_beta',
  aliases: ['Au'],
  start_end_parity: 'same',
  sequence: [
    { pose: 'GINGA_RLB', action: 'base_entry', stance: 'rlb', pattern: { id: 'au-p1', label: 'Ginga entry' } },
    { pose: 'AU_CP2', action: 'load', transition: { momentum: 'creating' } },
    { pose: 'AU_CP3', action: 'hand_entry', transition: { momentum: 'creating' } },
    { pose: 'AU_CP4', action: 'inversion', pattern: { id: 'au-p2', label: 'Au', canonical_pose_ref: 'AU_CP4' }, transition: { momentum: 'maintaining' } },
    { pose: 'AU_CP5', action: 'hand_exit', transition: { momentum: 'maintaining' } },
    { pose: 'AU_CP6', action: 'recovery', transition: { momentum: 'recovering' } },
    { pose: 'GINGA_RLB', action: 'base_exit', stance: 'rlb', pattern: { id: 'au-p3', label: 'Ginga exit' }, transition: { momentum: 'recovering' } },
  ],
});
