import { defineMovementOverGinga } from '../defineMovement.js';

export default defineMovementOverGinga({
  id: 'beija_flor',
  name: 'Beija-flor',
  kind: 'cyclic_oscillation',
  parameters: { direction: 'neutral', view: 'front' },
  rhythm_contract: 'beta_even_7',
  lineage_dialect: 'neutral_beta',
  aliases: ['Beija-flor'],
  start_end_parity: 'same',
  // cp2 panel (PARALELA) should mirror ginga cp2's right arrow, so cp3's
  // incoming transition is lateral right. cp3 panel's arrow comes from the
  // exit transition (lateral left) — matching ginga cp4.
  middle: [
    { pose: 'PARALELA', action: 'paralela', transition: { momentum: 'maintaining', motion: { kind: 'lateral', direction: 'right' } } },
    { pose: 'PARALELA', action: 'paralela', transition: { momentum: 'maintaining', motion: { kind: 'lateral', direction: 'right' } } },
  ],
  exit: { transition: { momentum: 'maintaining', motion: { kind: 'lateral', direction: 'left' } } },
});
