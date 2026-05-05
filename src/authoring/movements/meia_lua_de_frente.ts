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
  sequence: [
    { pose: 'GINGA_RLB', action: 'base_entry', stance: 'rlb', pattern: { id: 'mlf-p1', label: 'Right back' } },
    { pose: 'MLF_CP2', action: 'load' },
    { pose: 'MLF_CP4', action: 'arc_peak', pattern: { id: 'mlf-p2', label: 'Kick arc', canonical_pose_ref: 'MLF_CP4' } },
    { pose: 'MLF_CP3', action: 'lift' },
    { pose: 'MLF_CP6', action: 'follow_through', required: true },
    { pose: 'MLF_CP5', action: 'recovery', required: true },
    { pose: 'GINGA_RLB', action: 'base_exit', stance: 'rlb', pattern: { id: 'mlf-p3', label: 'Right back' } },
  ],
});
