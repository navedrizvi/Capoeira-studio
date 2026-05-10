import assert from 'node:assert/strict';
import { mkdtemp, readFile, stat } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { ACTION_VOCABULARY, BONE_CONNECTIONS, JOINT_NAMES } from '../src/domain/types.js';
import {
  buildIngestProposal,
  ClaudeVisionLLM,
  GEOMETRY_PROMPT_ID,
  loadGeometryPrompt,
  loadSemanticPrompt,
  parseIllustrationGeometry,
  parseSemanticFields,
  SEMANTIC_PROMPT_ID,
  writeProposalArtifacts,
} from '../src/ingest/index.js';

type PromptFixture = {
  prompt_id: string;
  version: number;
  structured_output: unknown;
};

test('VPI semantic prompt fixture parses against the current schema', async () => {
  const prompt = await loadSemanticPrompt();
  const fixture = await readFixture('vpi-semantic-fields.v1.fixture.json');

  assert.equal(prompt.id, SEMANTIC_PROMPT_ID);
  assert.equal(fixture.prompt_id, SEMANTIC_PROMPT_ID);
  assert.equal(fixture.version, prompt.version);
  assert.match(prompt.body, /ACTION_VOCABULARY/);
  assert.match(prompt.body, /GINGA_RLB/);
  assert.match(prompt.body, /STANDING_PARALLEL_PRE_KICK/);

  const parsed = parseSemanticFields(fixture.structured_output);
  assert.equal(parsed.phase, ACTION_VOCABULARY[parsed.action].phase);
  assert.equal(parsed.stance.id, 'rlb');
  assert.equal(parsed.description.weight, 'both_feet');
});

test('VPI illustration geometry prompt fixture parses against the current schema', async () => {
  const prompt = await loadGeometryPrompt();
  const fixture = await readFixture('vpi-geometry-from-illustration.v1.fixture.json');

  assert.equal(prompt.id, GEOMETRY_PROMPT_ID);
  assert.equal(fixture.prompt_id, GEOMETRY_PROMPT_ID);
  assert.equal(fixture.version, prompt.version);
  assert.match(prompt.body, /ingest_method/);
  assert.match(prompt.body, /llm_geometry/);
  assert.match(prompt.body, /Joint Names/);

  const parsed = parseIllustrationGeometry(fixture.structured_output);
  assert.equal(parsed.ingest_method, 'llm_geometry');
  assert.deepEqual(Object.keys(parsed.joints).sort(), [...JOINT_NAMES].sort());
  assert.ok(parsed.joints.left_ankle.y <= parsed.joints.left_knee.y);
  assert.ok(parsed.joints.right_ankle.y <= parsed.joints.right_knee.y);
  for (const [from, to] of BONE_CONNECTIONS) {
    const length = distance(parsed.joints[from], parsed.joints[to]);
    assert.ok(length > 0.05, `${from}->${to} should have nonzero length`);
    assert.ok(length < 1.2, `${from}->${to} should stay within plausible fixture scale`);
  }
});

test('VPI Claude provider uses the env-key contract and parses mocked semantic output', async () => {
  const fixture = await readFixture('vpi-semantic-fields.v1.fixture.json');
  const calls: Array<{ url: string; init: RequestInit }> = [];
  const provider = new ClaudeVisionLLM({
    apiKey: 'test-key',
    model: 'test-model',
    fetchImpl: async (url, init) => {
      calls.push({ url: String(url), init: init ?? {} });
      return new Response(JSON.stringify({
        content: [{ type: 'text', text: JSON.stringify(fixture.structured_output) }],
      }), { status: 200 });
    },
  });

  const parsed = await provider.describe(
    { image_path: path.resolve('tests/__fixtures__/ingest/illustration-au.png'), media_type: 'image/png' },
    { movement_id: 'ginga', pose_id: 'TEST_POSE' },
  );

  assert.equal(parsed.action, 'base_entry');
  assert.equal(calls.length, 1);
  assert.equal(calls[0]?.url, 'https://api.anthropic.com/v1/messages');
  assert.equal((calls[0]?.init.headers as Record<string, string>)['x-api-key'], 'test-key');
  assert.match(String(calls[0]?.init.body), /ACTION_VOCABULARY/);
});

test('VPI Claude provider parses mocked illustration geometry output', async () => {
  const fixture = await readFixture('vpi-geometry-from-illustration.v1.fixture.json');
  const provider = new ClaudeVisionLLM({
    apiKey: 'test-key',
    fetchImpl: async () => new Response(JSON.stringify({
      content: [{ type: 'text', text: JSON.stringify(fixture.structured_output) }],
    }), { status: 200 }),
  });

  const parsed = await provider.describeGeometry(
    { image_path: path.resolve('tests/__fixtures__/ingest/illustration-au.png'), media_type: 'image/png' },
    { movement_id: 'au', pose_id: 'TEST_GEOMETRY' },
  );

  assert.deepEqual(Object.keys(parsed).sort(), [...JOINT_NAMES].sort());
});

test('VPI llm_geometry fixture builds a proposal JSON and preview SVG without live ML', async () => {
  const semanticFixture = await readFixture('vpi-semantic-fields.v1.fixture.json');
  const geometryFixture = await readFixture('vpi-geometry-from-illustration.v1.fixture.json');
  const semantic = parseSemanticFields(semanticFixture.structured_output);
  const geometry = parseIllustrationGeometry(geometryFixture.structured_output);

  const proposal = buildIngestProposal({
    movement_id: 'fixture_movement',
    pose_id: 'TEST_LLM_GEOMETRY_POSE',
    source: {
      image_path: path.resolve('tests/__fixtures__/ingest/illustration-au.png'),
      media_type: 'image/png',
    },
    ingest_method: 'llm_geometry',
    semantic,
    joints: geometry.joints,
  });
  const outRoot = await mkdtemp(path.join(os.tmpdir(), 'capoeira-vpi-'));
  const { jsonPath, commitJsonPath, previewPath } = await writeProposalArtifacts(proposal, {
    rootDir: outRoot,
    capturedAt: new Date('2026-01-01T00:00:00.000Z'),
  });

  const json = JSON.parse(await readFile(jsonPath, 'utf8')) as {
    id?: unknown;
    provenance?: { source?: { ingest_method?: unknown } };
    vpi_review?: { notes?: unknown[] };
  };
  const commitJson = JSON.parse(await readFile(commitJsonPath, 'utf8')) as {
    id?: unknown;
    provenance?: { source?: { ingest_method?: unknown } };
    vpi_review?: unknown;
  };
  const preview = await readFile(previewPath, 'utf8');
  assert.equal(json.id, 'TEST_LLM_GEOMETRY_POSE');
  assert.equal(commitJson.id, 'TEST_LLM_GEOMETRY_POSE');
  assert.equal(json.provenance?.source?.ingest_method, 'llm_geometry');
  assert.equal(commitJson.provenance?.source?.ingest_method, 'llm_geometry');
  assert.equal(commitJson.vpi_review, undefined);
  assert.ok(json.vpi_review?.notes?.some((note) => typeof note === 'string' && note.includes('Bone-ratio advisory')));
  assert.match(preview, /<svg/);
  assert.match(preview, /data-pose-id="TEST_LLM_GEOMETRY_POSE"/);
  assert.ok((await stat(previewPath)).size > 500);
});

async function readFixture(fileName: string): Promise<PromptFixture> {
  const fixturePath = path.resolve('tests/__fixtures__/ingest', fileName);
  return JSON.parse(await readFile(fixturePath, 'utf8')) as PromptFixture;
}

function distance(
  a: { x: number; y: number; z: number },
  b: { x: number; y: number; z: number },
): number {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}
