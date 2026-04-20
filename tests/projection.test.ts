import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { parseMovementJson } from '../src/domain/schema.js';
import { JOINT_NAMES } from '../src/domain/types.js';
import { computeProjectionBox, projectPose } from '../src/render/project.js';

async function loadAu() {
  return parseMovementJson(JSON.parse(await readFile('content/movements/au.json', 'utf8')));
}

test('front projection returns normalized points for all joints', async () => {
  const movement = await loadAu();
  const box = computeProjectionBox(movement.canonical_poses);

  for (const pose of movement.canonical_poses) {
    const projected = projectPose(pose, 'front', box);
    assert.deepEqual(Object.keys(projected.joints).sort(), [...JOINT_NAMES].sort());
    for (const joint of Object.values(projected.joints)) {
      assert.ok(joint.x >= 0 && joint.x <= 1, `${pose.id} projected x out of range`);
      assert.ok(joint.y >= 0 && joint.y <= 1, `${pose.id} projected y out of range`);
    }
  }
});
