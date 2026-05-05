import { defineMovement } from '../defineMovement.js';

export default defineMovement({
  id: 'bencao',
  name: 'Bencao',
  kind: 'reversible_pose_function',
  parameters: { direction: 'left_to_right', view: 'front' },
  rhythm_contract: 'beta_even_7',
  lineage_dialect: 'neutral_beta',
  aliases: ['Bencao'],
  start_end_parity: 'same',
  sequence: [
    { pose: 'GINGA_RLB', action: 'base_entry', stance: 'rlb', pattern: { label: 'Ginga entry' } },
    { pose: 'MLF_CP2', action: 'load' },
    { pose: 'BENCAO_IMPACT', action: 'impact', pattern: { label: 'Impact', canonical_pose_ref: 'BENCAO_IMPACT' } },
    { pose: 'BENCAO_LANDING', action: 'recovery' },
    { pose: 'GINGA_RLB', action: 'base_exit', stance: 'rlb', pattern: { label: 'Ginga exit' } },
  ],
});
