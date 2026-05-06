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
    { pose: 'GINGA_RLB', action: 'base_entry' },
    { pose: 'STANDING_PARALLEL_PRE_KICK', action: 'load' },
    { pose: 'MLF_CP4', action: 'arc_peak', transition: { motion: { kind: 'limb_arc', limb: 'left_leg', direction: 'counter_clockwise', arc_position: 0 } } },
    { pose: 'CHAMBER_LEFT_KNEE_FORWARD', action: 'lift', transition: { motion: { kind: 'limb_arc', limb: 'left_leg', direction: 'counter_clockwise', arc_position: 45 } } },
    { pose: 'EXTENDED_LEFT_LEG_FOLLOW_THROUGH', action: 'follow_through', required: true, transition: { motion: { kind: 'limb_arc', limb: 'left_leg', direction: 'counter_clockwise', arc_position: 90 } } },
    { pose: 'MLF_CP5', action: 'recovery', required: true, transition: { motion: { kind: 'limb_arc', limb: 'left_leg', direction: 'counter_clockwise', arc_position: 180 } } },
    { pose: 'GINGA_RLB', action: 'base_exit', transition: { motion: { kind: 'limb_arc', limb: 'left_leg', direction: 'counter_clockwise', arc_position: 270 } } },
  ],
});
