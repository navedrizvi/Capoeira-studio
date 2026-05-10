import { defineMovement } from '../defineMovement.js';

export default defineMovement({
  id: 'beija_flor',
  name: 'Beija-flor',
  kind: 'cyclic_oscillation',
  parameters: { direction: 'neutral', view: 'front' },
  rhythm_contract: 'beta_even_7',
  lineage_dialect: 'neutral_beta',
  aliases: ['Beija-flor'],
  start_end_parity: 'same',
  sequence: [
    { pose: 'GINGA_RLB', action: 'base_entry' },
    { pose: 'PARALELA', action: 'paralela', transition: { momentum: 'maintaining', motion: { kind: 'lateral', direction: 'right' } } },
    { pose: 'PARALELA', action: 'paralela', transition: { momentum: 'maintaining', motion: { kind: 'lateral', direction: 'left' } } },
    { pose: 'GINGA_RLB', action: 'base_exit', transition: { momentum: 'maintaining', motion: { kind: 'lateral', direction: 'left' } } },
  ],
});
