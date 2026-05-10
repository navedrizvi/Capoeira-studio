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
  // cp2 panel (PARALELA) should mirror ginga cp2's right arrow, so the
  // impact CP3 is authored with an incoming lateral-right transition
  // (rendered on the cp2 panel). After the impact, the recovery CP4
  // (PARALELA) continues the rightward momentum (rendered as a right arrow
  // on the cp3/impact panel) before finally recovering left toward the exit.
  middle: [
    { pose: 'PARALELA', action: 'paralela', transition: { momentum: 'maintaining', motion: { kind: 'lateral', direction: 'right' } } },
    { pose: 'BEIJA_FLOR_IMPACT', action: 'impact', transition: { momentum: 'maintaining', motion: { kind: 'lateral', direction: 'right' } } },
    { pose: 'PARALELA', action: 'recovery', transition: { momentum: 'recovering', motion: { kind: 'lateral', direction: 'right' } } },
  ],
  exit: { transition: { momentum: 'maintaining', motion: { kind: 'lateral', direction: 'left' } } },
});
