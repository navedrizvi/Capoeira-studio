import { defineVariantMovement } from '../defineMovement.js';

export default defineVariantMovement({
  id: 'ginga_cocorinha',
  name: 'Ginga (Cocorinha)',
  variant_of: 'ginga',
  replace: [
    { ordinal: 2, checkpoint: { pose: 'COCORINHA', action: 'paralela', movement_ref: 'cocorinha', transition: { momentum: 'maintaining' } } },
    { ordinal: 4, checkpoint: { pose: 'COCORINHA', action: 'paralela', transition: { momentum: 'maintaining' } } },
  ],
  aliases: ['Ginga Cocorinha'],
  description: {
    intent: 'Ginga variant using Cocorinha as the middle beat — a deep squat evasion instead of the upright parallel step.',
    family: 'ginga',
    landing_intent: 'cyclic',
    aliases_extended: ['ginga cocorinha', 'ginga with cocorinha'],
  },
});
