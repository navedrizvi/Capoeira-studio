import type { MotionAnnotation, Stance } from './types.js';

/**
 * The default outgoing motion for a stance — what "leaving this stance" means
 * in terms of weight transfer, absent any movement-specific override.
 *
 * This is a property of the stance itself:
 * - `rlb` (right leg back) means weight is biased toward the left foot, and
 *   leaving that configuration shifts weight toward the figure's right.
 * - `llb` is the mirror.
 * - Other stances (`cocorinha`, `esquiva_lado`, `transient`) have no single
 *   default — the movement must declare its motion explicitly.
 *
 * Pure domain helper. The compiler consults this when a transition's source
 * pose has a stance default and no motion was authored; otherwise authored
 * motion always wins.
 */
export function defaultOutgoingMotionForStance(stance: Stance | undefined): MotionAnnotation | undefined {
  if (!stance) return undefined;
  if (stance.id === 'rlb') return { kind: 'lateral', direction: 'right' };
  if (stance.id === 'llb') return { kind: 'lateral', direction: 'left' };
  return undefined;
}
