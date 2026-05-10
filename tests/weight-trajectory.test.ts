import assert from 'node:assert/strict';
import test from 'node:test';
import type { Transition } from '../src/domain/types.js';
import { deriveWeightTrajectory } from '../src/domain/weight_trajectory.js';
import { resolveMovement } from '../src/domain/schema.js';
import { expectPresent, loadUniverse } from './helpers.js';

function tx(from: string, to: string, motion?: Transition['motion']): Transition {
  return {
    id: `${from}->${to}`,
    from,
    to,
    ...(motion === undefined ? {} : { motion }),
  };
}

test('deriveWeightTrajectory returns neutral/none/empty for no transitions', () => {
  const traj = deriveWeightTrajectory(undefined);
  assert.equal(traj.net_lateral, 'neutral');
  assert.equal(traj.net_spin, 'none');
  assert.deepEqual(traj.phases, []);
});

test('deriveWeightTrajectory returns neutral/none/empty when no motion is set', () => {
  const traj = deriveWeightTrajectory([tx('A', 'B'), tx('B', 'C')]);
  assert.equal(traj.net_lateral, 'neutral');
  assert.equal(traj.net_spin, 'none');
  assert.deepEqual(traj.phases, []);
});

test('deriveWeightTrajectory sums lateral and groups matching runs', () => {
  const transitions: Transition[] = [
    tx('A', 'B', { kind: 'lateral', direction: 'right' }),
    tx('B', 'C', { kind: 'lateral', direction: 'right' }),
    tx('C', 'D', { kind: 'lateral', direction: 'left' }),
    tx('D', 'E', { kind: 'lateral', direction: 'left' }),
  ];
  const traj = deriveWeightTrajectory(transitions);
  assert.equal(traj.net_lateral, 'neutral'); // R + R + L + L = 0
  assert.equal(traj.phases.length, 2);
  assert.deepEqual(traj.phases[0], {
    from_ordinal: 1,
    to_ordinal: 3,
    motion: { kind: 'lateral', direction: 'right' },
  });
  assert.deepEqual(traj.phases[1], {
    from_ordinal: 3,
    to_ordinal: 5,
    motion: { kind: 'lateral', direction: 'left' },
  });
});

test('deriveWeightTrajectory reports net lateral right when rights dominate', () => {
  const transitions: Transition[] = [
    tx('A', 'B', { kind: 'lateral', direction: 'right' }),
    tx('B', 'C'),
    tx('C', 'D', { kind: 'lateral', direction: 'right' }),
  ];
  const traj = deriveWeightTrajectory(transitions);
  assert.equal(traj.net_lateral, 'right');
  assert.equal(traj.phases.length, 2); // gap breaks the run
});

test('deriveWeightTrajectory tracks limb_arc by limb and direction', () => {
  const transitions: Transition[] = [
    tx('A', 'B', { kind: 'limb_arc', limb: 'left_leg', direction: 'clockwise' }),
    tx('B', 'C', { kind: 'limb_arc', limb: 'left_leg', direction: 'clockwise' }),
    tx('C', 'D', { kind: 'limb_arc', limb: 'right_leg', direction: 'clockwise' }),
  ];
  const traj = deriveWeightTrajectory(transitions);
  assert.equal(traj.net_lateral, 'neutral');
  assert.equal(traj.phases.length, 2);
  assert.deepEqual(expectPresent(traj.phases[0]).motion, { kind: 'limb_arc', limb: 'left_leg', direction: 'clockwise' });
  assert.deepEqual(expectPresent(traj.phases[1]).motion, { kind: 'limb_arc', limb: 'right_leg', direction: 'clockwise' });
});

test('ginga has neutral net lateral and two lateral phases (R then L)', async () => {
  const universe = await loadUniverse();
  const ginga = universe.movements.find((m) => m.id === 'ginga');
  assert.ok(ginga);
  assert.ok(ginga.weight_trajectory);
  assert.equal(ginga.weight_trajectory.net_lateral, 'neutral');
  assert.equal(ginga.weight_trajectory.phases.length, 2);
  const firstPhase = expectPresent(ginga.weight_trajectory.phases[0]);
  const secondPhase = expectPresent(ginga.weight_trajectory.phases[1]);
  assert.equal(firstPhase.motion.kind, 'lateral');
  assert.equal(firstPhase.motion.kind === 'lateral' ? firstPhase.motion.direction : undefined, 'right');
  assert.equal(secondPhase.motion.kind === 'lateral' ? secondPhase.motion.direction : undefined, 'left');
});

test('au has net lateral right', async () => {
  const universe = await loadUniverse();
  const au = universe.movements.find((m) => m.id === 'au');
  assert.ok(au);
  assert.ok(au.weight_trajectory);
  assert.equal(au.weight_trajectory.net_lateral, 'right');
});

test('mirrored queixada flips limb_arc direction and limb side', async () => {
  const universe = await loadUniverse();
  const qLeft = resolveMovement(universe, 'queixada_left');
  assert.ok(qLeft.weight_trajectory);
  const limbPhase = qLeft.weight_trajectory.phases.find((p) => p.motion.kind === 'limb_arc');
  assert.ok(limbPhase);
  const motion = limbPhase.motion as { kind: 'limb_arc'; limb: string; direction: string };
  assert.equal(motion.limb, 'right_leg'); // mirrored from left_leg
  assert.equal(motion.direction, 'counter_clockwise'); // mirrored from clockwise
});
