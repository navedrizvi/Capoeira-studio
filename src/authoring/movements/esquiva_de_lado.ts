import { defineMovementOverGinga } from '../defineMovement.js';

export default defineMovementOverGinga({
  id: 'esquiva_de_lado',
  name: 'Esquiva de Lado',
  kind: 'reversible_pose_function',
  parameters: { direction: 'neutral', view: 'front' },
  rhythm_contract: 'beta_even_7',
  lineage_dialect: 'neutral_beta',
  aliases: ['Esquiva de Lado'],
  start_end_parity: 'same',
  description: {
    intent: 'A lateral lean evasion — the body shifts weight to one side and leans away to dodge a kick, staying mobile and low.',
    family: 'evasion',
    landing_intent: 'same_side',
    aliases_extended: ['esquiva de lado', 'side evasion', 'lateral dodge', 'esquiva lateral'],
  },
  middle: [
    { pose: 'ESQUIVA_DE_LADO', action: 'esquiva', transition: { momentum: 'maintaining' } },
  ],
  exit: { transition: { momentum: 'recovering' } },
});
