import { defineVariantMovement } from '../defineMovement.js';

export default defineVariantMovement({
  id: 'au_de_uma_mao',
  name: 'Au de uma mao',
  variant_of: 'au',
  replace: [
    { ordinal: 4, checkpoint: { pose: 'AU_DE_UMA_MAO_CP4', action: 'one_hand_peak', transition: { momentum: 'maintaining' } } },
    { ordinal: 5, checkpoint: { pose: 'AU_DE_UMA_MAO_CP5', action: 'one_hand_exit', transition: { momentum: 'maintaining' } } },
  ],
  aliases: ['Au de uma mao'],
  description: {
    intent: 'A one-handed cartwheel — the body inverts laterally with only one hand on the ground, requiring greater shoulder strength and balance.',
    family: 'au',
    landing_intent: 'same_side',
    aliases_extended: ['au de uma mao', 'one-hand au', 'one hand cartwheel'],
  },
});
