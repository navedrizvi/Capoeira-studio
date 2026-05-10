import { defineMovementOverGinga } from '../defineMovement.js';

export default defineMovementOverGinga({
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
  middle: [
    { pose: 'COCORINHA', action: 'evasion', transition: { momentum: 'maintaining' } },
  ],
  exit: { transition: { momentum: 'recovering' } },
});
