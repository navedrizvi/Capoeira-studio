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
  description: {
    intent: 'A low squat evasion — the body drops into a deep crouch to evade a high attack, with hands guarding or touching the ground.',
    family: 'evasion',
    landing_intent: 'same_side',
    aliases_extended: ['cocorinha', 'squat', 'low evasion', 'agachamento'],
  },
  sequence: [
    { pose: 'GINGA_RLB', action: 'base_entry', pattern: { label: 'Ginga entry' } },
    { pose: 'COCORINHA', action: 'evasion', pattern: { label: 'Cocorinha', canonical_pose_ref: 'COCORINHA' }, transition: { momentum: 'maintaining' } },
    { pose: 'GINGA_RLB', action: 'base_exit', pattern: { label: 'Ginga exit' }, transition: { momentum: 'recovering' } },
  ],
});
