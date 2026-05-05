import { defineMovement } from '../defineMovement.js';

export default defineMovement({
  id: 'ginga_cocorinha',
  name: 'Ginga (Cocorinha)',
  kind: 'cyclic_oscillation',
  parameters: { direction: 'neutral', view: 'front' },
  rhythm_contract: 'beta_even_7',
  lineage_dialect: 'neutral_beta',
  aliases: ['Ginga Cocorinha'],
  start_end_parity: 'same',
  description: {
    intent: 'Ginga variant using Cocorinha as the middle beat — a deep squat evasion instead of the upright parallel step.',
    family: 'ginga',
    landing_intent: 'cyclic',
    aliases_extended: ['ginga cocorinha', 'ginga with cocorinha'],
  },
  sequence: [
    { pose: 'GINGA_RLB', action: 'base_entry', pattern: { label: 'Right back' } },
    { pose: 'COCORINHA', action: 'paralela', movement_ref: 'cocorinha', pattern: { label: 'Cocorinha', movement_ref: 'cocorinha' }, transition: { momentum: 'maintaining' } },
    { pose: 'GINGA_LLB', action: 'opposite_base', pattern: { label: 'Left back' }, transition: { momentum: 'maintaining' } },
    { pose: 'COCORINHA', action: 'paralela', transition: { momentum: 'maintaining' } },
    { pose: 'GINGA_RLB', action: 'base_exit', transition: { momentum: 'maintaining' } },
  ],
});
