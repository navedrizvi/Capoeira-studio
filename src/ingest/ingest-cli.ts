#!/usr/bin/env node
import { access, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { ClaudeVisionLLM } from './claude.js';
import { GeminiVisionLLM } from './gemini.js';
import { canonicalizeLandmarks } from './canonicalize.js';
import type { AuthoredPoseAtom } from '../authoring/types.js';
import { parseIllustrationGeometry } from './llm-geometry.js';
import type { GeometryVisionLLM } from './llm-geometry.js';
import type { VisionLLM } from './llm-semantic.js';
import { parseSemanticFields } from './llm-semantic.js';
import type { HighQualityReviewVisionLLM, QualityMode } from './high-quality.js';
import {
  applyCritiquePatch,
  buildSourceProportionReport,
  parseHighQualityCorrection,
  parsePreviewCritique,
} from './high-quality.js';
import { buildIngestProposal, DEFAULT_INGEST_AUTHOR, writeProposalArtifacts } from './proposal.js';
import { meanConfidence, parseLandmarkSample, runPoseModel } from './pose-model.js';
import { remapLandmarks33ToJoints } from './landmark-remap.js';
import { isRecord } from './validation.js';
import type { IngestMethod, LandmarkVisionLLM, SemanticFields } from './types.js';

type ProviderName = 'claude' | 'gemini';
type Provider = VisionLLM & GeometryVisionLLM & Partial<LandmarkVisionLLM> & Partial<HighQualityReviewVisionLLM>;

async function main(): Promise<void> {
  const { values } = parseArgs({
    options: {
      image: { type: 'string' },
      'pose-id': { type: 'string' },
      movement: { type: 'string' },
      method: { type: 'string', default: 'hybrid' },
      quality: { type: 'string', default: 'standard' },
      provider: { type: 'string' },
      'derived-from': { type: 'string' },
      label: { type: 'string' },
      author: { type: 'string', default: DEFAULT_INGEST_AUTHOR },
      'out-root': { type: 'string' },
      'semantic-json': { type: 'string' },
      'geometry-json': { type: 'string' },
      'landmarks-json': { type: 'string' },
      'correction-json': { type: 'string' },
      'critique-json': { type: 'string' },
      'review-focus': { type: 'string' },
      'confidence-threshold': { type: 'string', default: '0.5' },
    },
  });

  const imagePath = required(values.image, '--image');
  const poseId = required(values['pose-id'], '--pose-id');
  const movementId = required(values.movement, '--movement');
  const requestedMethod = parseMethod(values.method);
  const quality = parseQuality(values.quality);
  const confidenceThreshold = Number.parseFloat(values['confidence-threshold'] ?? '0.5');
  if (!Number.isFinite(confidenceThreshold)) throw new Error('--confidence-threshold must be a finite number');

  const source = { image_path: imagePath };
  const context = { movement_id: movementId, pose_id: poseId };
  const provider = resolveProvider(values.provider, quality);
  const semantic = await loadSemantic(source.image_path, values['semantic-json'], provider, context);
  const label = values.label;
  const effectiveSemantic: SemanticFields = label === undefined ? semantic : { ...semantic, label };

  if (quality === 'high') {
    const result = await runHighQualityPipeline({
      imagePath,
      poseId,
      movementId,
      source,
      requestedMethod,
      provider,
      context,
      semantic: effectiveSemantic,
      confidenceThreshold,
      author: values.author ?? DEFAULT_INGEST_AUTHOR,
      ...(values['out-root'] === undefined ? {} : { outRoot: values['out-root'] }),
      ...(values['landmarks-json'] === undefined ? {} : { landmarksJson: values['landmarks-json'] }),
      ...(values['correction-json'] === undefined ? {} : { correctionJson: values['correction-json'] }),
      ...(values['critique-json'] === undefined ? {} : { critiqueJson: values['critique-json'] }),
      ...(values['review-focus'] === undefined ? {} : { reviewFocus: values['review-focus'] }),
      ...(values['derived-from'] === undefined ? {} : { derivedFrom: values['derived-from'] }),
    });
    for (const artifactPath of result.paths) {
      process.stdout.write(`Wrote ${artifactPath}\n`);
    }
    return;
  }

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

type HighQualityPipelineInput = {
  imagePath: string;
  poseId: string;
  movementId: string;
  source: { image_path: string };
  requestedMethod: IngestMethod;
  provider: Provider;
  context: { movement_id: string; pose_id: string };
  semantic: SemanticFields;
  confidenceThreshold: number;
  author: string;
  outRoot?: string;
  landmarksJson?: string;
  correctionJson?: string;
  critiqueJson?: string;
  reviewFocus?: string;
  derivedFrom?: string;
};

async function runHighQualityPipeline(input: HighQualityPipelineInput): Promise<{ paths: string[] }> {
  if (input.requestedMethod === 'llm_geometry') {
    throw new Error('--quality high requires pose_model or hybrid method so the first draft comes from landmarks');
  }

  const initialGeometry = await resolvePoseModelGeometry({
    imagePath: input.imagePath,
    provider: input.provider,
    semantic: input.semantic,
    confidenceThreshold: input.confidenceThreshold,
    ...(input.landmarksJson === undefined ? {} : { landmarksJson: input.landmarksJson }),
  });
  const sourceJoints = remapLandmarks33ToJoints(initialGeometry.sample).joints;
  const initialProposal = buildIngestProposal({
    movement_id: input.movementId,
    pose_id: input.poseId,
    source: input.source,
    ingest_method: 'pose_model',
    semantic: input.semantic,
    joints: initialGeometry.joints,
    angle_notes: initialGeometry.sourceNote,
    ...(input.derivedFrom === undefined ? {} : { derived_from: input.derivedFrom }),
  });
  const initialArtifact = await writeProposalArtifacts(initialProposal, {
    ...(input.outRoot === undefined ? {} : { rootDir: input.outRoot }),
    artifactStem: `${input.poseId}.initial`,
    author: input.author,
    notes: [
      initialGeometry.sourceNote,
      'High-quality VPI initial pass: pose-model landmarks normalized with source-proportion preservation before structured Gemini correction.',
    ],
  });

  const initialPreviewSvg = await readFile(initialArtifact.previewPath, 'utf8');
  const initialPreviewPose = initialProposal.preview_pose ?? initialProposal.pose;
  const proportionReport = buildSourceProportionReport({
    sourceJoints,
    initialJoints: initialGeometry.joints,
  });
  const correction = await loadHighQualityCorrection({
    imagePath: input.imagePath,
    explicitPath: input.correctionJson,
    provider: input.provider,
    source: input.source,
    context: input.context,
    semantic: input.semantic,
    draftPose: initialPreviewPose,
    draftPreviewSvg: initialPreviewSvg,
    proportionReport,
    ...(input.reviewFocus === undefined ? {} : { reviewFocus: input.reviewFocus }),
  });

  const correctedProposal = buildIngestProposal({
    movement_id: input.movementId,
    pose_id: input.poseId,
    source: input.source,
    ingest_method: 'hybrid',
    semantic: correction.semantic,
    joints: correction.joints,
    angle_notes: [
      'High-quality VPI correction: pose-model source-proportion draft reviewed with structured Gemini correction.',
      ...correction.notes,
    ].join(' '),
    ...(input.derivedFrom === undefined ? {} : { derived_from: input.derivedFrom }),
  });
  const correctedArtifact = await writeProposalArtifacts(correctedProposal, {
    ...(input.outRoot === undefined ? {} : { rootDir: input.outRoot }),
    artifactStem: `${input.poseId}.corrected`,
    author: input.author,
    notes: correction.notes,
  });

  const correctedPreviewSvg = await readFile(correctedArtifact.previewPath, 'utf8');
  const correctedPreviewPose = correctedProposal.preview_pose ?? correctedProposal.pose;
  const finalProportionReport = buildSourceProportionReport({
    sourceJoints,
    initialJoints: initialGeometry.joints,
    correctedJoints: correction.joints,
  });
  const proportionsPath = artifactPath(input.outRoot, input.movementId, `${input.poseId}.proportions.json`);
  await writeFile(proportionsPath, `${JSON.stringify(finalProportionReport, null, 2)}\n`, 'utf8');

  const critique = await loadPreviewCritique({
    imagePath: input.imagePath,
    explicitPath: input.critiqueJson,
    provider: input.provider,
    source: input.source,
    context: input.context,
    correctedPose: correctedPreviewPose,
    correctedPreviewSvg,
    proportionReport: finalProportionReport,
    ...(input.reviewFocus === undefined ? {} : { reviewFocus: input.reviewFocus }),
  });
  const critiquePath = artifactPath(input.outRoot, input.movementId, `${input.poseId}.critique.json`);
  await writeFile(critiquePath, `${JSON.stringify(critique, null, 2)}\n`, 'utf8');

  const finalJoints = applyCritiquePatch(correction.joints, critique);
  const finalProposal = buildIngestProposal({
    movement_id: input.movementId,
    pose_id: input.poseId,
    source: input.source,
    ingest_method: 'hybrid',
    semantic: correction.semantic,
    joints: finalJoints,
    angle_notes: [
      'High-quality VPI final: pose-model source-proportion draft, structured Gemini correction, and rendered preview critique.',
      `Critique decision: ${critique.decision}.`,
      ...critique.reasons,
    ].join(' '),
    ...(input.derivedFrom === undefined ? {} : { derived_from: input.derivedFrom }),
  });
  const finalArtifact = await writeProposalArtifacts(finalProposal, {
    ...(input.outRoot === undefined ? {} : { rootDir: input.outRoot }),
    author: input.author,
    notes: [
      `Preview critique decision: ${critique.decision}.`,
      ...critique.reasons,
      'Nano Banana Pro was not used in the canonical joint path.',
    ],
  });

  return {
    paths: [
      initialArtifact.jsonPath,
      initialArtifact.commitJsonPath,
      initialArtifact.previewPath,
      correctedArtifact.jsonPath,
      correctedArtifact.commitJsonPath,
      correctedArtifact.previewPath,
      proportionsPath,
      critiquePath,
      finalArtifact.jsonPath,
      finalArtifact.commitJsonPath,
      finalArtifact.previewPath,
    ],
  };
}

async function resolvePoseModelGeometry(input: {
  imagePath: string;
  provider: Provider;
  semantic: SemanticFields;
  confidenceThreshold: number;
  landmarksJson?: string;
}): Promise<{
  sample: ReturnType<typeof parseLandmarkSample>;
  joints: ReturnType<typeof canonicalizeLandmarks>['joints'];
  confidence: ReturnType<typeof canonicalizeLandmarks>['confidence'];
  sourceNote: string;
}> {
  const sidecar = input.landmarksJson ?? await findSidecar(`${input.imagePath}.landmarks.json`);
  const isGeminiDetection = !sidecar && !!input.provider.detectLandmarks;
  const sample = sidecar
    ? parseLandmarkSample(await readStructuredOutput(sidecar))
    : input.provider.detectLandmarks
    ? await input.provider.detectLandmarks({ image_path: input.imagePath })
    : await runPoseModel({ image_path: input.imagePath });
  const mean = meanConfidence(sample);
  const canonical = canonicalizeLandmarks(sample, {
    confidenceThreshold: input.confidenceThreshold,
    groundContacts: input.semantic.ground_contacts,
    isInverted: input.semantic.description.facing === 'inverted',
    preserveSourceProportions: true,
  });

  return {
    sample,
    joints: canonical.joints,
    confidence: canonical.confidence,
    sourceNote: isGeminiDetection
      ? `High-quality initial geometry produced by Gemini-based landmark detection with source-proportion preservation; mean confidence ${mean.toFixed(3)}.`
      : `High-quality initial geometry produced by pose_model landmarks with source-proportion preservation; mean confidence ${mean.toFixed(3)}.`,
  };
}

async function loadHighQualityCorrection(input: {
  imagePath: string;
  explicitPath: string | undefined;
  provider: Provider;
  source: { image_path: string };
  context: { movement_id: string; pose_id: string };
  semantic: SemanticFields;
  draftPose: AuthoredPoseAtom;
  draftPreviewSvg: string;
  proportionReport: ReturnType<typeof buildSourceProportionReport>;
  reviewFocus?: string;
}): Promise<ReturnType<typeof parseHighQualityCorrection>> {
  const sidecar = input.explicitPath ?? await findSidecar(`${input.imagePath}.correction.json`);
  if (sidecar) return parseHighQualityCorrection(await readStructuredOutput(sidecar));
  if (!input.provider.correctHighQualityPose) {
    throw new Error('--quality high requires --correction-json or a provider that supports structured high-quality correction');
  }
  return input.provider.correctHighQualityPose(input.source, {
    movement_id: input.context.movement_id,
    pose_id: input.context.pose_id,
    semantic: input.semantic,
    draft_pose: input.draftPose,
    draft_preview_svg: input.draftPreviewSvg,
    proportion_report: input.proportionReport,
    ...(input.reviewFocus === undefined ? {} : { review_focus: input.reviewFocus }),
  });
}

async function loadPreviewCritique(input: {
  imagePath: string;
  explicitPath: string | undefined;
  provider: Provider;
  source: { image_path: string };
  context: { movement_id: string; pose_id: string };
  correctedPose: AuthoredPoseAtom;
  correctedPreviewSvg: string;
  proportionReport: ReturnType<typeof buildSourceProportionReport>;
  reviewFocus?: string;
}): Promise<ReturnType<typeof parsePreviewCritique>> {
  const sidecar = input.explicitPath ?? await findSidecar(`${input.imagePath}.critique.json`);
  if (sidecar) return parsePreviewCritique(await readStructuredOutput(sidecar));
  if (!input.provider.critiqueHighQualityPose) {
    throw new Error('--quality high requires --critique-json or a provider that supports structured preview critique');
  }
  return input.provider.critiqueHighQualityPose(input.source, {
    movement_id: input.context.movement_id,
    pose_id: input.context.pose_id,
    corrected_pose: input.correctedPose,
    corrected_preview_svg: input.correctedPreviewSvg,
    proportion_report: input.proportionReport,
    ...(input.reviewFocus === undefined ? {} : { review_focus: input.reviewFocus }),
  });
}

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

function parseQuality(value: string | undefined): QualityMode {
  if (value === undefined || value === 'standard') return 'standard';
  if (value === 'high') return 'high';
  throw new Error(`--quality must be standard or high; got ${value}`);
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
function resolveProvider(flag: string | undefined, quality: QualityMode): Provider {
  const requested = parseProvider(flag);
  const hasClaude = Boolean(process.env.INGEST_LLM_API_KEY);
  const hasGemini = Boolean(process.env.INGEST_GEMINI_API_KEY ?? process.env.GEMINI_API_KEY);

  if (requested === 'gemini') return new GeminiVisionLLM({ quality: quality === 'high' ? 'high' : 'budget' });
  if (requested === 'claude') return new ClaudeVisionLLM();

  // No explicit flag: infer from available keys.
  if (hasGemini && !hasClaude) return new GeminiVisionLLM({ quality: quality === 'high' ? 'high' : 'budget' });
  return new ClaudeVisionLLM();
}

function artifactPath(rootDir: string | undefined, movementId: string, fileName: string): string {
  return path.join(rootDir ?? process.cwd(), 'review/artifacts/proposed-atoms', movementId, fileName);
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  process.stderr.write(`Error: ${message}\n`);
  process.exitCode = 1;
});
