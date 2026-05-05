import { defineMovement } from '../defineMovement.js';

export default defineMovement({
  id: 'cocorinha',
  name: 'Cocorinha',
  kind: 'reversible_pose_function',
  parameters: { direction: 'neutral', view: 'front' },
  rhythm_contract: 'beta_even_7',
  lineage_dialect: 'neutral_beta',
  aliases: ['Cocorinha'],
  start_end_parity: 'same',
  sequence: [
    { pose: 'GINGA_RLB', action: 'base_entry', stance: 'rlb', pattern: { id: 'c-p1', label: 'Ginga entry' } },
    { pose: 'COCORINHA', action: 'evasion', pattern: { id: 'c-p2', label: 'Cocorinha', canonical_pose_ref: 'COCORINHA' }, transition: { momentum: 'maintaining' } },
    { pose: 'GINGA_RLB', action: 'base_exit', stance: 'rlb', pattern: { id: 'c-p3', label: 'Ginga exit' }, transition: { momentum: 'recovering' } },
  ],
});
