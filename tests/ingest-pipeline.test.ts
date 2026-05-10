import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtemp, readFile, stat, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { loadUniverse } from './helpers.js';
import { CANONICAL_SKELETON, WORLD_FRAME } from '../src/domain/index.js';
import { BONE_CONNECTIONS } from '../src/domain/types.js';
import { parseCapoeiraUniverseJson } from '../src/domain/schema.js';
import {
  canonicalizeLandmarks,
  remapLandmarks33ToJoints,
  runPoseModel,
} from '../src/ingest/index.js';

test('VPI.0 domain prerequisites expose world frame, skeleton ratios, and default hand-authored provenance', async () => {
  assert.equal(WORLD_FRAME.floor_y, 0);
  assert.equal(CANONICAL_SKELETON['neck:pelvis'], 1);

  const universe = await loadUniverse();
  assert.ok(universe.pose_atoms.length > 0);
  // Atoms without explicit provenance in source JSON must default to
  // hand_authored (the VPI.0 schema-default contract). Captured atoms
  // produced via VPI ingest (e.g. BEIJA_FLOR_IMPACT) legitimately carry
  // provenance.kind === 'captured', so we assert existence of the default
  // rather than universality.
  assert.ok(
    universe.pose_atoms.some((pose) => pose.provenance.kind === 'hand_authored'),
    'expected at least one pose atom to default to hand_authored provenance',
  );
  for (const pose of universe.pose_atoms) {
    assert.ok(
      pose.provenance.kind === 'hand_authored' || pose.provenance.kind === 'captured',
      `${pose.id} provenance must be hand_authored or captured; got ${pose.provenance.kind}`,
    );
  }
});

test('VPI.2 fixture photo produces deterministic BlazePose landmarks and 15-joint remap', async () => {
  const sample = await runPoseModel({
    image_path: path.resolve('tests/__fixtures__/ingest/photo-ginga-sample.jpg'),
    media_type: 'image/jpeg',
  });

  assert.equal(sample.landmarks.length, 33);
  assert.equal(sample.confidence.length, 33);
  const leftAnkle = sample.landmarks[27];
  const leftKnee = sample.landmarks[25];
  const leftHip = sample.landmarks[23];
  const rightAnkle = sample.landmarks[28];
  const rightKnee = sample.landmarks[26];
  const rightHip = sample.landmarks[24];
  assert.ok(leftAnkle && leftKnee && leftHip && rightAnkle && rightKnee && rightHip);
  assert.ok(leftAnkle.y < leftKnee.y);
  assert.ok(leftKnee.y < leftHip.y);
  assert.ok(rightAnkle.y < rightKnee.y);
  assert.ok(rightKnee.y < rightHip.y);

  const remapped = remapLandmarks33ToJoints(sample);
  assert.deepEqual(Object.keys(remapped.joints).sort(), [
    'head',
    'left_ankle',
    'left_elbow',
    'left_hip',
    'left_knee',
    'left_shoulder',
    'left_wrist',
    'neck',
    'pelvis',
    'right_ankle',
    'right_elbow',
    'right_hip',
    'right_knee',
    'right_shoulder',
    'right_wrist',
  ]);
});

test('VPI.4 canonicalizes fixture landmarks into project space deterministically', async () => {
  const sample = await runPoseModel({
    image_path: path.resolve('tests/__fixtures__/ingest/photo-ginga-sample.jpg'),
    media_type: 'image/jpeg',
  });
  const first = canonicalizeLandmarks(sample, { groundContacts: ['left_foot', 'right_foot'] });
  const second = canonicalizeLandmarks(sample, { groundContacts: ['left_foot', 'right_foot'] });

  assert.deepEqual(first, second);
  assert.ok(Math.abs(first.joints.pelvis.x) < 1e-9);
  assert.ok(Math.abs(first.joints.pelvis.z) < 1e-9);
  assert.ok(Math.min(first.joints.left_ankle.y, first.joints.right_ankle.y) < 1e-9);

  const torso = distance(first.joints.neck, first.joints.pelvis);
  for (const [from, to] of BONE_CONNECTIONS) {
    const key = `${from}:${to}` as keyof typeof CANONICAL_SKELETON;
    const reverseKey = `${to}:${from}` as keyof typeof CANONICAL_SKELETON;
    const expectedRatio = CANONICAL_SKELETON[key] ?? CANONICAL_SKELETON[reverseKey];
    assert.ok(expectedRatio !== undefined, `missing skeleton ratio for ${from}:${to}`);
    const ratio = distance(first.joints[from], first.joints[to]) / torso;
    assert.ok(
      Math.abs(ratio - expectedRatio) <= 0.05,
      `${from}->${to} ratio ${ratio.toFixed(3)} should be near ${expectedRatio}`,
    );
  }
});

test('VPI.6 CLI writes a photo proposal JSON and preview SVG from fixture sidecars', async () => {
  const outRoot = await mkdtemp(path.join(os.tmpdir(), 'capoeira-vpi-photo-'));
  execFileSync(process.execPath, [
    'dist/src/ingest/ingest-cli.js',
    '--image',
    path.resolve('tests/__fixtures__/ingest/photo-ginga-sample.jpg'),
    '--pose-id',
    'TEST_PHOTO_POSE',
    '--movement',
    'chapa',
    '--out-root',
    outRoot,
  ], { cwd: process.cwd(), stdio: 'pipe' });

  await assertProposal(outRoot, 'chapa', 'TEST_PHOTO_POSE', 'hybrid');
});

test('VPI.6 CLI writes an illustration proposal JSON and preview SVG from fixture sidecars', async () => {
  const outRoot = await mkdtemp(path.join(os.tmpdir(), 'capoeira-vpi-illustration-'));
  execFileSync(process.execPath, [
    'dist/src/ingest/ingest-cli.js',
    '--image',
    path.resolve('tests/__fixtures__/ingest/illustration-au.png'),
    '--pose-id',
    'TEST_ILLUSTRATION_POSE',
    '--movement',
    'au',
    '--method',
    'llm_geometry',
    '--out-root',
    outRoot,
  ], { cwd: process.cwd(), stdio: 'pipe' });

  await assertProposal(outRoot, 'au', 'TEST_ILLUSTRATION_POSE', 'llm_geometry');
});

test('VPI.6 --derived-from writes a derived commit atom while preserving preview geometry', async () => {
  const outRoot = await mkdtemp(path.join(os.tmpdir(), 'capoeira-vpi-derived-'));
  execFileSync(process.execPath, [
    'dist/src/ingest/ingest-cli.js',
    '--image',
    path.resolve('tests/__fixtures__/ingest/illustration-au.png'),
    '--pose-id',
    'TEST_DERIVED_POSE',
    '--movement',
    'au',
    '--method',
    'llm_geometry',
    '--derived-from',
    'AU_CP4',
    '--out-root',
    outRoot,
  ], { cwd: process.cwd(), stdio: 'pipe' });

  const artifactDir = path.join(outRoot, 'review/artifacts/proposed-atoms/au');
  const review = JSON.parse(await readFile(path.join(artifactDir, 'TEST_DERIVED_POSE.json'), 'utf8')) as Record<string, unknown>;
  const commit = JSON.parse(await readFile(path.join(artifactDir, 'TEST_DERIVED_POSE.commit.json'), 'utf8')) as Record<string, unknown>;
  const preview = await readFile(path.join(artifactDir, 'TEST_DERIVED_POSE.preview.svg'), 'utf8');

  for (const artifact of [review, commit]) {
    assert.equal(artifact.derived_from, 'AU_CP4');
    assert.equal('joints' in artifact, false);
    assert.equal('body' in artifact, false);
    assert.equal('angles' in artifact, false);
  }
  assert.match(preview, /<svg/);
  assert.match(preview, /data-pose-id="TEST_DERIVED_POSE"/);
});

test('VPI.6 --method pose_model does not fall back when confidence is below threshold', async () => {
  const outRoot = await mkdtemp(path.join(os.tmpdir(), 'capoeira-vpi-pose-model-'));
  execFileSync(process.execPath, [
    'dist/src/ingest/ingest-cli.js',
    '--image',
    path.resolve('tests/__fixtures__/ingest/photo-ginga-sample.jpg'),
    '--pose-id',
    'TEST_LOW_CONFIDENCE_POSE_MODEL',
    '--movement',
    'chapa',
    '--method',
    'pose_model',
    '--confidence-threshold',
    '1.01',
    '--out-root',
    outRoot,
  ], { cwd: process.cwd(), stdio: 'pipe' });

  await assertProposal(outRoot, 'chapa', 'TEST_LOW_CONFIDENCE_POSE_MODEL', 'pose_model');
});

test('VPI.6b --quality high writes initial, corrected, proportion, critique, and final artifacts', async () => {
  const outRoot = await mkdtemp(path.join(os.tmpdir(), 'capoeira-vpi-high-'));
  const semanticFixture = JSON.parse(await readFile(
    path.resolve('tests/__fixtures__/ingest/vpi-semantic-fields.v1.fixture.json'),
    'utf8',
  )) as { structured_output: unknown };
  const geometryFixture = JSON.parse(await readFile(
    path.resolve('tests/__fixtures__/ingest/vpi-geometry-from-illustration.v1.fixture.json'),
    'utf8',
  )) as { structured_output: { joints?: unknown } };
  const correctionPath = path.join(outRoot, 'correction.json');
  const critiquePath = path.join(outRoot, 'critique.json');
  await writeFile(correctionPath, `${JSON.stringify({
    semantic_fields: semanticFixture.structured_output,
    joints: geometryFixture.structured_output.joints,
    notes: ['Fixture high-quality correction.'],
  }, null, 2)}\n`, 'utf8');
  await writeFile(critiquePath, `${JSON.stringify({
    decision: 'accept',
    reasons: ['Fixture preview critique accepted the corrected proposal.'],
    checks: {
      height_envelope: 'match',
      leg_length: 'match',
      knee_ankle_reach: 'match',
      support_hand: 'match',
      torso_tilt: 'match',
      arm_reach: 'match',
      negative_space: 'match',
    },
  }, null, 2)}\n`, 'utf8');

  execFileSync(process.execPath, [
    'dist/src/ingest/ingest-cli.js',
    '--image',
    path.resolve('tests/__fixtures__/ingest/photo-ginga-sample.jpg'),
    '--pose-id',
    'TEST_HIGH_POSE',
    '--movement',
    'chapa',
    '--quality',
    'high',
    '--correction-json',
    correctionPath,
    '--critique-json',
    critiquePath,
    '--out-root',
    outRoot,
  ], { cwd: process.cwd(), stdio: 'pipe' });

  const artifactDir = path.join(outRoot, 'review/artifacts/proposed-atoms/chapa');
  for (const fileName of [
    'TEST_HIGH_POSE.initial.json',
    'TEST_HIGH_POSE.initial.commit.json',
    'TEST_HIGH_POSE.initial.preview.svg',
    'TEST_HIGH_POSE.corrected.json',
    'TEST_HIGH_POSE.corrected.commit.json',
    'TEST_HIGH_POSE.corrected.preview.svg',
    'TEST_HIGH_POSE.proportions.json',
    'TEST_HIGH_POSE.critique.json',
    'TEST_HIGH_POSE.json',
    'TEST_HIGH_POSE.commit.json',
    'TEST_HIGH_POSE.preview.svg',
  ]) {
    assert.ok((await stat(path.join(artifactDir, fileName))).isFile(), `${fileName} should exist`);
  }

  const initial = JSON.parse(await readFile(path.join(artifactDir, 'TEST_HIGH_POSE.initial.json'), 'utf8')) as Record<string, unknown>;
  const final = JSON.parse(await readFile(path.join(artifactDir, 'TEST_HIGH_POSE.json'), 'utf8')) as Record<string, unknown>;
  const proportions = JSON.parse(await readFile(path.join(artifactDir, 'TEST_HIGH_POSE.proportions.json'), 'utf8')) as {
    contract?: unknown;
    ratio_checks?: Record<string, unknown>;
  };
  const critique = JSON.parse(await readFile(path.join(artifactDir, 'TEST_HIGH_POSE.critique.json'), 'utf8')) as {
    decision?: unknown;
  };

  assert.equal((initial.provenance as { source?: { ingest_method?: unknown } }).source?.ingest_method, 'pose_model');
  assert.equal((final.provenance as { source?: { ingest_method?: unknown } }).source?.ingest_method, 'hybrid');
  assert.equal(typeof proportions.contract, 'string');
  assert.equal(typeof proportions.ratio_checks?.height_to_torso, 'number');
  assert.equal(critique.decision, 'accept');
});

async function assertProposal(
  outRoot: string,
  movementId: string,
  poseId: string,
  ingestMethod: 'pose_model' | 'llm_geometry' | 'hybrid',
): Promise<void> {
  const jsonPath = path.join(outRoot, 'review/artifacts/proposed-atoms', movementId, `${poseId}.json`);
  const commitJsonPath = path.join(outRoot, 'review/artifacts/proposed-atoms', movementId, `${poseId}.commit.json`);
  const previewPath = path.join(outRoot, 'review/artifacts/proposed-atoms', movementId, `${poseId}.preview.svg`);
  const proposal = JSON.parse(await readFile(jsonPath, 'utf8')) as Record<string, unknown>;
  const commitProposal = JSON.parse(await readFile(commitJsonPath, 'utf8')) as Record<string, unknown>;
  const preview = await readFile(previewPath, 'utf8');

  assert.equal(proposal.id, poseId);
  assert.equal(commitProposal.id, poseId);
  assert.equal('vpi_review' in commitProposal, false);
  assert.equal((proposal.provenance as { source?: { ingest_method?: unknown } }).source?.ingest_method, ingestMethod);
  assert.equal((commitProposal.provenance as { source?: { ingest_method?: unknown } }).source?.ingest_method, ingestMethod);
  assert.match(preview, /<svg/);
  assert.match(preview, new RegExp(`data-pose-id="${poseId}"`));
  assert.ok((await stat(previewPath)).size > 500);

  const parsed = parseCapoeiraUniverseJson({
    id: 'capoeira-beta-universe',
    name: 'VPI proposal validation universe',
    pose_atoms: [proposal],
    movements: [],
    sequences: [],
    dialogues: [],
    rhythms: [],
    lineages: [],
  });
  assert.equal(parsed.pose_atoms[0]?.id, poseId);

  const parsedCommit = parseCapoeiraUniverseJson({
    id: 'capoeira-beta-universe',
    name: 'VPI commit validation universe',
    pose_atoms: [commitProposal],
    movements: [],
    sequences: [],
    dialogues: [],
    rhythms: [],
    lineages: [],
  });
  assert.equal(parsedCommit.pose_atoms[0]?.id, poseId);
}

function distance(
  a: { x: number; y: number; z: number },
  b: { x: number; y: number; z: number },
): number {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}
