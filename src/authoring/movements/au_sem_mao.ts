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
  description: {
    intent: 'A no-hands aerial cartwheel — the body inverts laterally without touching the ground, a fully aerial acrobatic movement.',
    family: 'au',
    landing_intent: 'same_side',
    aliases_extended: ['au sem mao', 'no-hands au', 'aerial cartwheel'],
  },
  sequence: [
    { pose: 'GINGA_RLB', action: 'base_entry', pattern: { label: 'Ginga entry' } },
    { pose: 'AU_CP2', action: 'load', transition: { momentum: 'creating' } },
    { pose: 'AU_SEM_MAO_CP3', action: 'aerial_entry', transition: { momentum: 'creating' } },
    {
      pose: 'AU_SEM_MAO_CP4',
      action: 'aerial_peak',
      pattern: { label: 'Au sem mao', canonical_pose_ref: 'AU_SEM_MAO_CP4' },
      transition: { momentum: 'maintaining' },
    },
    { pose: 'AU_SEM_MAO_CP5', action: 'aerial_exit', transition: { momentum: 'maintaining' } },
    { pose: 'AU_CP6', action: 'recovery', transition: { momentum: 'recovering' } },
    { pose: 'GINGA_RLB', action: 'base_exit', pattern: { label: 'Ginga exit' }, transition: { momentum: 'recovering' } },
  ],
});
