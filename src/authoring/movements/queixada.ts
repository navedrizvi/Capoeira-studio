import { defineMovement } from '../defineMovement.js';

export default defineMovement({
  id: 'queixada',
  name: 'Queixada',
  kind: 'reversible_pose_function',
  parameters: { direction: 'left_to_right', view: 'front' },
  rhythm_contract: 'beta_even_7',
  lineage_dialect: 'neutral_beta',
  aliases: ['quesada', 'Quesada'],
  start_end_parity: 'opposite',
  description: {
    intent: 'A horizontal arc kick — the kicking leg sweeps outward in a wide arc after a cross-step and load, landing on the opposite ginga side.',
    family: 'queixada',
    landing_intent: 'opposite_side',
    aliases_extended: ['queixada', 'quesada', 'outside crescent kick'],
  },
  sequence: [
    { pose: 'GINGA_RLB', action: 'base_entry' },
    {
      pose: 'ESQUIVA_DE_LADO',
      action: 'esquiva',
      movement_ref: 'esquiva_de_lado',
      transition: { momentum: 'creating' },
    },
    { pose: 'CROSS_STEP_RIGHT_TO_LEFT', action: 'cross_step', transition: { momentum: 'maintaining' } },
    { pose: 'KICK_LOAD_OPPOSITE_HIP', action: 'load', transition: { momentum: 'maintaining' } },
    { pose: 'KICK_IMPACT_HORIZONTAL_ARC', action: 'impact', transition: { momentum: 'maintaining', motion: { kind: 'limb_arc', limb: 'left_leg', direction: 'clockwise', arc_position: 180 } } },
    {
      pose: 'KICK_PEAK_HORIZONTAL_ARC',
      action: 'arc_peak',
      transition: { momentum: 'maintaining', motion: { kind: 'limb_arc', limb: 'left_leg', direction: 'clockwise', arc_position: 90 } },
    },
    { pose: 'GINGA_LLB', action: 'base_exit', transition: { momentum: 'recovering', motion: { kind: 'limb_arc', limb: 'left_leg', direction: 'clockwise', arc_position: 45 } }, final_motion: { kind: 'limb_arc', limb: 'left_leg', direction: 'clockwise', arc_position: 270 } },
  ],
});
