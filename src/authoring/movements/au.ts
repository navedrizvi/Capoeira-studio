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
  description: {
    intent: 'A two-handed cartwheel — the body inverts laterally with both hands on the ground, returning to the same ginga side.',
    family: 'au',
    landing_intent: 'same_side',
    aliases_extended: ['au', 'cartwheel', 'au normal'],
  },
  sequence: [
    { pose: 'GINGA_RLB', action: 'base_entry' },
    { pose: 'AU_CP2', action: 'load', transition: { momentum: 'creating' } },
    { pose: 'AU_CP3', action: 'hand_entry', transition: { momentum: 'creating' } },
    { pose: 'AU_CP4', action: 'inversion', transition: { momentum: 'maintaining' } },
    { pose: 'AU_CP5', action: 'hand_exit', transition: { momentum: 'maintaining' } },
    { pose: 'AU_CP6', action: 'recovery', transition: { momentum: 'recovering' } },
    { pose: 'GINGA_RLB', action: 'base_exit', transition: { momentum: 'recovering' } },
  ],
});
