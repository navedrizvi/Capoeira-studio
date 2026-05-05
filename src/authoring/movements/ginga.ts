import { defineMovement } from '../defineMovement.js';

export default defineMovement({
  id: 'ginga',
  name: 'Ginga',
  kind: 'cyclic_oscillation',
  parameters: { direction: 'neutral', view: 'front' },
  rhythm_contract: 'beta_even_7',
  lineage_dialect: 'neutral_beta',
  aliases: ['Ginga'],
  start_end_parity: 'same',
  sequence: [
    { pose: 'GINGA_RLB', action: 'base_entry', stance: 'rlb', pattern: { id: 'g-p1', label: 'Right back' } },
    { pose: 'COCORINHA', action: 'paralela', movement_ref: 'cocorinha', pattern: { id: 'g-p2', label: 'Cocorinha', movement_ref: 'cocorinha' }, transition: { momentum: 'maintaining' } },
    { pose: 'GINGA_LLB', action: 'opposite_base', stance: 'llb', pattern: { id: 'g-p3', label: 'Left back' }, transition: { momentum: 'maintaining' } },
    { pose: 'COCORINHA', action: 'paralela', transition: { momentum: 'maintaining' } },
    { pose: 'GINGA_RLB', action: 'base_exit', transition: { momentum: 'maintaining' } },
  ],
});
