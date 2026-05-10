#!/usr/bin/env node
import { access, readFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import { ClaudeVisionLLM } from './claude.js';
import { GeminiVisionLLM } from './gemini.js';
import { canonicalizeLandmarks } from './canonicalize.js';
import { parseIllustrationGeometry } from './llm-geometry.js';
import type { GeometryVisionLLM } from './llm-geometry.js';
import type { VisionLLM } from './llm-semantic.js';
import { parseSemanticFields } from './llm-semantic.js';
import { buildIngestProposal, DEFAULT_INGEST_AUTHOR, writeProposalArtifacts } from './proposal.js';
import { meanConfidence, parseLandmarkSample, runPoseModel } from './pose-model.js';
import { isRecord } from './validation.js';
import type { IngestMethod, LandmarkVisionLLM, SemanticFields } from './types.js';

type ProviderName = 'claude' | 'gemini';
type Provider = VisionLLM & GeometryVisionLLM & Partial<LandmarkVisionLLM>;

async function main(): Promise<void> {
  const { values } = parseArgs({
    options: {
      image: { type: 'string' },
      'pose-id': { type: 'string' },
      movement: { type: 'string' },
      method: { type: 'string', default: 'hybrid' },
      provider: { type: 'string' },
      'derived-from': { type: 'string' },
      label: { type: 'string' },
      author: { type: 'string', default: DEFAULT_INGEST_AUTHOR },
      'out-root': { type: 'string' },
      'semantic-json': { type: 'string' },
      'geometry-json': { type: 'string' },
      'landmarks-json': { type: 'string' },
      'confidence-threshold': { type: 'string', default: '0.5' },
    },
  });

  const imagePath = required(values.image, '--image');
  const poseId = required(values['pose-id'], '--pose-id');
  const movementId = required(values.movement, '--movement');
  const requestedMethod = parseMethod(values.method);
  const confidenceThreshold = Number.parseFloat(values['confidence-threshold'] ?? '0.5');
  if (!Number.isFinite(confidenceThreshold)) throw new Error('--confidence-threshold must be a finite number');

  const source = { image_path: imagePath };
  const context = { movement_id: movementId, pose_id: poseId };
  const provider = resolveProvider(values.provider);
  const semantic = await loadSemantic(source.image_path, values['semantic-json'], provider, context);
  const label = values.label;
  const effectiveSemantic: SemanticFields = label === undefined ? semantic : { ...semantic, label };

  const geometry = await resolveGeometry({
    imagePath,
    method: requestedMethod,
    provider,
    context,
    semantic: effectiveSemantic,
    confidenceThreshold,
    ...(values['landmarks-json'] === undefined ? {} : { landmarksJson: values['landmarks-json'] }),
    ...(values['geometry-json'] === undefined ? {} : { geometryJson: values['geometry-json'] }),
  });

  const proposal = buildIngestProposal({
    movement_id: movementId,
    pose_id: poseId,
    source,
    ingest_method: geometry.ingestMethod,
    semantic: effectiveSemantic,
    joints: geometry.joints,
    angle_notes: geometry.sourceNote,
    ...(values['derived-from'] === undefined ? {} : { derived_from: values['derived-from'] }),
  });
  if (geometry.confidence !== undefined) {
    proposal.confidence = geometry.confidence;
  }

  const result = await writeProposalArtifacts(proposal, {
    ...(values['out-root'] === undefined ? {} : { rootDir: values['out-root'] }),
    author: values.author ?? DEFAULT_INGEST_AUTHOR,
    notes: [
      geometry.sourceNote,
    ],
  });

  process.stdout.write(`Wrote ${result.jsonPath}\n`);
  process.stdout.write(`Wrote ${result.commitJsonPath}\n`);
  process.stdout.write(`Wrote ${result.previewPath}\n`);
}

type ResolveGeometryInput = {
  imagePath: string;
  method: IngestMethod;
  provider: Provider;
  context: { movement_id: string; pose_id: string };
  semantic: SemanticFields;
  confidenceThreshold: number;
  landmarksJson?: string;
  geometryJson?: string;
};

async function resolveGeometry(input: ResolveGeometryInput): Promise<{
  joints: ReturnType<typeof parseIllustrationGeometry>['joints'];
  confidence?: ReturnType<typeof canonicalizeLandmarks>['confidence'];
  ingestMethod: IngestMethod;
  sourceNote: string;
}> {
  if (input.method === 'llm_geometry') {
    const joints = await loadIllustrationGeometry(input.imagePath, input.geometryJson, input.provider, input.context);
    return {
      joints,
      ingestMethod: 'llm_geometry',
      sourceNote: 'Geometry produced by VPI llm_geometry illustration fallback.',
    };
  }

  const sidecar = input.landmarksJson ?? await findSidecar(`${input.imagePath}.landmarks.json`);
  const isGeminiDetection = !sidecar && !!input.provider.detectLandmarks;
  const sample = sidecar
    ? parseLandmarkSample(await readStructuredOutput(sidecar))
    : input.provider.detectLandmarks
    ? await input.provider.detectLandmarks({ image_path: input.imagePath })
    : await runPoseModel({ image_path: input.imagePath });
  const mean = meanConfidence(sample);

  if (input.method === 'hybrid' && mean < input.confidenceThreshold) {
    const joints = await loadIllustrationGeometry(input.imagePath, input.geometryJson, input.provider, input.context);
    return {
      joints,
      ingestMethod: 'hybrid',
      sourceNote: `Hybrid fallback used llm_geometry because mean pose-model confidence ${mean.toFixed(3)} was below ${input.confidenceThreshold}.`,
    };
  }

  const canonical = canonicalizeLandmarks(sample, {
    confidenceThreshold: input.confidenceThreshold,
    groundContacts: input.semantic.ground_contacts,
    isInverted: input.semantic.description.facing === 'inverted',
  });
  return {
    joints: canonical.joints,
    confidence: canonical.confidence,
    ingestMethod: input.method,
    sourceNote: isGeminiDetection
      ? `Geometry produced by Gemini-based landmark detection; mean confidence ${mean.toFixed(3)}.`
      : `Geometry produced by pose_model landmarks; mean confidence ${mean.toFixed(3)}.`,
  };
}

async function loadSemantic(
  imagePath: string,
  explicitPath: string | undefined,
  provider: Provider,
  context: { movement_id: string; pose_id: string },
): Promise<SemanticFields> {
  const sidecar = explicitPath ?? await findSidecar(`${imagePath}.semantic.json`);
  if (sidecar) return parseSemanticFields(await readStructuredOutput(sidecar));
  return provider.describe({ image_path: imagePath }, context);
}

async function loadIllustrationGeometry(
  imagePath: string,
  explicitPath: string | undefined,
  provider: Provider,
  context: { movement_id: string; pose_id: string },
): Promise<ReturnType<typeof parseIllustrationGeometry>['joints']> {
  const sidecar = explicitPath ?? await findSidecar(`${imagePath}.geometry.json`);
  if (sidecar) return parseIllustrationGeometry(await readStructuredOutput(sidecar)).joints;
  return provider.describeGeometry({ image_path: imagePath }, context);
}

async function readStructuredOutput(filePath: string): Promise<unknown> {
  const parsed = JSON.parse(await readFile(filePath, 'utf8')) as unknown;
  if (isRecord(parsed) && 'structured_output' in parsed) return parsed.structured_output;
  return parsed;
}

async function findSidecar(filePath: string): Promise<string | undefined> {
  try {
    await access(filePath);
    return filePath;
  } catch {
    return undefined;
  }
}

function required(value: string | undefined, flag: string): string {
  if (!value) throw new Error(`${flag} is required`);
  return value;
}

function parseMethod(value: string | undefined): IngestMethod {
  if (value === 'pose_model' || value === 'llm_geometry' || value === 'hybrid') return value;
  throw new Error(`--method must be pose_model, llm_geometry, or hybrid; got ${value ?? '<missing>'}`);
}

function parseProvider(value: string | undefined): ProviderName | undefined {
  if (value === undefined) return undefined;
  if (value === 'claude' || value === 'gemini') return value;
  throw new Error(`--provider must be claude or gemini; got ${value}`);
}

/**
 * Pick a vision provider.
 *
 * - If `--provider` is explicit, use that. Error if the matching API key is
 *   missing AND no sidecars are present (the provider is only actually
 *   invoked when a sidecar is absent, so we defer the key check to call
 *   time).
 * - If `--provider` is absent, auto-detect from env: prefer Claude if its
 *   key is set, otherwise Gemini if its key is set, otherwise fall back to
 *   Claude (which will error with a clear "key required" message only if
 *   the pipeline actually tries to call it — sidecars skip that path).
 */
function resolveProvider(flag: string | undefined): Provider {
  const requested = parseProvider(flag);
  const hasClaude = Boolean(process.env.INGEST_LLM_API_KEY);
  const hasGemini = Boolean(process.env.INGEST_GEMINI_API_KEY ?? process.env.GEMINI_API_KEY);

  if (requested === 'gemini') return new GeminiVisionLLM();
  if (requested === 'claude') return new ClaudeVisionLLM();

  // No explicit flag: infer from available keys.
  if (hasGemini && !hasClaude) return new GeminiVisionLLM();
  return new ClaudeVisionLLM();
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  process.stderr.write(`Error: ${message}\n`);
  process.exitCode = 1;
});
