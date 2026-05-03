import assert from 'node:assert/strict';
import test from 'node:test';
import { JOINT_NAMES } from '../src/domain/types.js';
import { computeProjectionBox, projectPose } from '../src/render/project.js';
import { loadUniverse } from './helpers.js';

test('front projection returns normalized points for all joints in the universe', async () => {
  const universe = await loadUniverse();
  const box = computeProjectionBox(universe.pose_atoms);

  for (const pose of universe.pose_atoms) {
    const projected = projectPose(pose, box);
    assert.deepEqual(Object.keys(projected.joints).sort(), [...JOINT_NAMES].sort());
    for (const joint of Object.values(projected.joints)) {
      assert.ok(joint.x >= 0 && joint.x <= 1, `${pose.id} projected x out of range`);
      assert.ok(joint.y >= 0 && joint.y <= 1, `${pose.id} projected y out of range`);
    }
  }
});
