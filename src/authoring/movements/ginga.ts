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
  description: {
    intent: 'The foundational cyclic base movement — a side-to-side weight shift through a low middle beat, building rhythm and reading the opponent.',
    family: 'ginga',
    landing_intent: 'cyclic',
    aliases_extended: ['ginga', 'base', 'jogo de corpo'],
  },
  sequence: [
    { pose: 'GINGA_RLB', action: 'base_entry', pattern: { label: 'Right back' } },
    { pose: 'PARALELA', action: 'paralela', pattern: { label: 'Paralela', canonical_pose_ref: 'PARALELA' }, transition: { momentum: 'maintaining' } },
    { pose: 'GINGA_LLB', action: 'opposite_base', pattern: { label: 'Left back' }, transition: { momentum: 'maintaining' } },
    { pose: 'PARALELA', action: 'paralela', transition: { momentum: 'maintaining' } },
    { pose: 'GINGA_RLB', action: 'base_exit', transition: { momentum: 'maintaining' } },
  ],
});
