import { defineMovement } from '../defineMovement.js';

export default defineMovement({
  id: 'step_fienta',
  name: 'Step Fienta',
  kind: 'reversible_pose_function',
  parameters: { direction: 'neutral', view: 'front' },
  rhythm_contract: 'beta_even_7',
  lineage_dialect: 'neutral_beta',
  aliases: ['Step Fienta'],
  start_end_parity: 'same',
  sequence: [
    { pose: 'GINGA_RLB', action: 'base_entry', stance: 'rlb', pattern: { id: 'sf-p1', label: 'Ginga entry' } },
    { pose: 'STEP_FIENTA', action: 'finta', pattern: { id: 'sf-p2', label: 'Step Fienta', canonical_pose_ref: 'STEP_FIENTA' }, transition: { momentum: 'creating' } },
    { pose: 'ESQUIVA_DE_LADO', action: 'esquiva', pattern: { id: 'sf-p3', label: 'Esquiva de Lado', canonical_pose_ref: 'ESQUIVA_DE_LADO' }, transition: { momentum: 'creating' } },
    { pose: 'STEP_FIENTA_BACK', action: 'recovery_step', pattern: { id: 'sf-p4', label: 'Left leg step back', canonical_pose_ref: 'STEP_FIENTA_BACK' }, transition: { momentum: 'recovering' } },
    { pose: 'GINGA_RLB', action: 'base_exit', stance: 'rlb', pattern: { id: 'sf-p5', label: 'Ginga exit' }, transition: { momentum: 'recovering' } },
  ],
});
