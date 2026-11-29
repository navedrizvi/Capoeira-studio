import { defineVariantMovement } from '../defineMovement.js';

const push = { kind: 'linear', angle_degrees: 30, limb: 'left_leg' } as const;

export default defineVariantMovement({
  id: 'chapa',
  name: 'Chapa',
  variant_of: 'martelo_front_sideways',
  aliases: ['Chapa', 'Chapa de frente'],
  description: {
    intent: 'Extend the sole straight forward from the shared side-on setup. Land in paralela, then return to ginga with the kicking leg back.',
    family: 'chapa',
    landing_intent: 'paralela',
  },
  replace: [{
    ordinal: 5,
    checkpoint: {
      pose: 'MARTELO_LEFT_IMPACT', action: 'impact',
      transition: { momentum: 'maintaining', motion: push },
      display_motion: push,
    },
  }],
});
