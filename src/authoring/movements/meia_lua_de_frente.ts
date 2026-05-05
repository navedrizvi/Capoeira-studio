import { defineMovement } from '../defineMovement.js';

export default defineMovement({
  id: 'meia_lua_de_frente',
  name: 'Meia Lua de Frente',
  kind: 'reversible_pose_function',
  parameters: { direction: 'left_to_right', view: 'front' },
  rhythm_contract: 'beta_even_7',
  lineage_dialect: 'neutral_beta',
  aliases: ['mia lua frent'],
  start_end_parity: 'same',
  description: {
    intent: 'A front half-moon kick — the leg lifts and sweeps in a forward arc from low to high, returning to the same ginga side.',
    family: 'meia_lua',
    landing_intent: 'same_side',
    aliases_extended: ['meia lua de frente', 'mia lua frent', 'front crescent kick', 'half moon front'],
  },
  sequence: [
    { pose: 'GINGA_RLB', action: 'base_entry', pattern: { label: 'Right back' } },
    { pose: 'MLF_CP2', action: 'load' },
    { pose: 'MLF_CP4', action: 'arc_peak', pattern: { label: 'Kick arc', canonical_pose_ref: 'MLF_CP4' } },
    { pose: 'MLF_CP3', action: 'lift' },
    { pose: 'MLF_CP6', action: 'follow_through', required: true },
    { pose: 'MLF_CP5', action: 'recovery', required: true },
    { pose: 'GINGA_RLB', action: 'base_exit', pattern: { label: 'Right back' } },
  ],
});
