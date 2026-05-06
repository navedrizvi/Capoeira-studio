import { defineVariantMovement } from '../defineMovement.js';

export default defineVariantMovement({
  id: 'au_sem_mao',
  name: 'Au sem mao',
  variant_of: 'au',
  replace: [
    { ordinal: 3, checkpoint: { pose: 'AU_SEM_MAO_CP3', action: 'aerial_entry', transition: { momentum: 'creating' } } },
    { ordinal: 4, checkpoint: { pose: 'AU_SEM_MAO_CP4', action: 'aerial_peak', transition: { momentum: 'maintaining' } } },
    { ordinal: 5, checkpoint: { pose: 'AU_SEM_MAO_CP5', action: 'aerial_exit', transition: { momentum: 'maintaining' } } },
  ],
  aliases: ['Au sem mao'],
  description: {
    intent: 'A no-hands aerial cartwheel — the body inverts laterally without touching the ground, a fully aerial acrobatic movement.',
    family: 'au',
    landing_intent: 'same_side',
    aliases_extended: ['au sem mao', 'no-hands au', 'aerial cartwheel'],
  },
});
