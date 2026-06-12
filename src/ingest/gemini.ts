import { readFile } from 'node:fs/promises';
import path from 'node:path';
import type { JointName } from '../domain/types.js';
import type { ImageSource, LandmarkSample, LandmarkVisionLLM, SemanticFields } from './types.js';
import type {
  HighQualityCorrectionContext,
  HighQualityReviewVisionLLM,
  PreviewCritiqueContext,
} from './high-quality.js';
import type { JsonSchema } from './schemas.js';
import type { GeometryVisionLLM } from './llm-geometry.js';
import type { SemanticPromptContext, VisionLLM } from './llm-semantic.js';
import {
  parseHighQualityCorrection,
  parsePreviewCritique,
} from './high-quality.js';
import { loadGeometryPrompt, parseIllustrationGeometry } from './llm-geometry.js';
import { loadSemanticPrompt, parseSemanticFields } from './llm-semantic.js';
import { loadPromptSpec } from './prompts.js';
import { parseLandmarkSample } from './pose-model.js';
import {
  HIGH_QUALITY_CORRECTION_JSON_SCHEMA,
  ILLUSTRATION_GEOMETRY_JSON_SCHEMA,
  LANDMARKS_33_JSON_SCHEMA,
  PREVIEW_CRITIQUE_JSON_SCHEMA,
  SEMANTIC_FIELDS_JSON_SCHEMA,
} from './schemas.js';

type FetchLike = typeof fetch;

export type GeminiVisionLLMOptions = {
  apiKey?: string;
  model?: string;
  quality?: 'high' | 'budget';
  endpoint?: string;
  maxTokens?: number;
  fetchImpl?: FetchLike;
};

type GeminiPart = {
  text?: string;
};

type GeminiResponse = {
  candidates?: Array<{
    content?: { parts?: unknown[] };
    finishReason?: string;
  }>;
  promptFeedback?: { blockReason?: string };
};

export const GEMINI_MODEL_LADDER = {
  high: 'gemini-3.1-pro-preview',
  budget: 'gemini-2.5-flash',
  image: 'gemini-3-pro-image-preview',
} as const;

/**
 * Google Gemini (Google AI Studio / Generative Language API) implementation
 * of the VPI vision provider contract.
 *
 * Auth: set `INGEST_GEMINI_API_KEY` (preferred) or Google's conventional
 * `GEMINI_API_KEY`. A free-tier key can be minted at https://aistudio.google.com.
 *
 * Model ladder: high-quality VPI defaults to
 * `INGEST_GEMINI_MODEL_HIGH=gemini-3.1-pro-preview`; budget mode defaults to
 * `INGEST_GEMINI_MODEL_BUDGET=gemini-2.5-flash`. `INGEST_GEMINI_MODEL` remains
 * a broad override for existing scripts.
 *
 * The provider requests schema-bound JSON output with
 * `generationConfig.responseFormat.text.mimeType = "application/json"` and a
 * local JSON schema. Runtime parsers still validate every provider response.
 */
export class GeminiVisionLLM implements VisionLLM, GeometryVisionLLM, LandmarkVisionLLM, HighQualityReviewVisionLLM {
  private readonly apiKey: string | undefined;
  private readonly model: string;
  private readonly endpoint: string;
  private readonly maxTokens: number;
  private readonly fetchImpl: FetchLike;

  constructor(options: GeminiVisionLLMOptions = {}) {
    this.apiKey = options.apiKey
      ?? process.env.INGEST_GEMINI_API_KEY
      ?? process.env.GEMINI_API_KEY;
    this.model = options.model
      ?? process.env.INGEST_GEMINI_MODEL
      ?? selectModelForQuality(options.quality ?? 'budget');
    this.endpoint = options.endpoint
      ?? process.env.INGEST_GEMINI_ENDPOINT
      ?? 'https://generativelanguage.googleapis.com/v1beta/models';
    this.maxTokens = options.maxTokens ?? readMaxTokensFromEnv();
    this.fetchImpl = options.fetchImpl ?? fetch;
  }

  async describe(image: ImageSource, context: SemanticPromptContext): Promise<SemanticFields> {
    const prompt = await loadSemanticPrompt();
    const raw = await this.callGemini(image, [
      prompt.body,
      '',
      'Return only the JSON object for the semantic fields. Do not wrap it in markdown, prose, or code fences.',
      contextBlock(context),
    ].join('\n'), SEMANTIC_FIELDS_JSON_SCHEMA);
    return parseSemanticFields(parseJsonObject(raw));
  }

  async describeGeometry(
    image: ImageSource,
    context: SemanticPromptContext,
  ): Promise<Record<JointName, { x: number; y: number; z: number }>> {
    const prompt = await loadGeometryPrompt();
    const raw = await this.callGemini(image, [
      prompt.body,
      '',
      'Return only the JSON object for the illustration geometry. Do not wrap it in markdown, prose, or code fences.',
      contextBlock(context),
    ].join('\n'), ILLUSTRATION_GEOMETRY_JSON_SCHEMA);
    return parseIllustrationGeometry(parseJsonObject(raw)).joints;
  }

  async detectLandmarks(image: ImageSource): Promise<LandmarkSample> {
    const prompt = await loadPromptSpec('vpi-landmarks-33');
    const raw = await this.callGemini(image, [
      prompt.body,
      '',
      'Return only the JSON object for the 33 landmarks. Do not wrap it in markdown, prose, or code fences.',
    ].join('\n'), LANDMARKS_33_JSON_SCHEMA);
    const parsed = parseJsonObject(raw) as { landmarks: Array<[number, number, number]>; confidence: number[] };

    // Gemini might return [y, x, z] as requested in the prompt, but parseLandmarkSample
    // expects { landmarks: Vec3[], confidence: number[] } where Vec3 is {x, y, z}.
    // Convert [y, x, z] to {x, y, z} if needed.
    const remapped = {
      landmarks: parsed.landmarks.map(([y, x, z]) => ({ x, y, z })),
      confidence: parsed.confidence,
    };

    return parseLandmarkSample(remapped);
  }

  async correctHighQualityPose(
    image: ImageSource,
    context: HighQualityCorrectionContext,
  ): Promise<ReturnType<typeof parseHighQualityCorrection>> {
    const raw = await this.callGemini(image, highQualityCorrectionPrompt(context), HIGH_QUALITY_CORRECTION_JSON_SCHEMA);
    return parseHighQualityCorrection(parseJsonObject(raw));
  }

  async critiqueHighQualityPose(
    image: ImageSource,
    context: PreviewCritiqueContext,
  ): Promise<ReturnType<typeof parsePreviewCritique>> {
    const raw = await this.callGemini(image, previewCritiquePrompt(context), PREVIEW_CRITIQUE_JSON_SCHEMA);
    return parsePreviewCritique(parseJsonObject(raw));
  }

  private async callGemini(image: ImageSource, text: string, schema: JsonSchema): Promise<string> {
    if (!this.apiKey) {
      throw new Error('INGEST_GEMINI_API_KEY (or GEMINI_API_KEY) is required for live VPI Gemini calls');
    }

    const imagePart = await toGeminiImagePart(image);
    const url = `${this.endpoint.replace(/\/$/, '')}/${this.model}:generateContent`;
    let response = await this.fetchImpl(url, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-goog-api-key': this.apiKey,
      },
      body: JSON.stringify(geminiRequestBody(imagePart, text, schema, this.maxTokens, 'responseFormat')),
    });

    if (!response.ok) {
      const body = await response.text();
      if (body.includes('responseFormat') && body.includes('Cannot find field')) {
        response = await this.fetchImpl(url, {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            'x-goog-api-key': this.apiKey,
          },
          body: JSON.stringify(geminiRequestBody(imagePart, text, schema, this.maxTokens, 'responseSchema')),
        });
      } else {
        throw new Error(`Gemini VPI provider failed with HTTP ${response.status}: ${body}`);
      }
    }

    if (!response.ok) {
      throw new Error(`Gemini VPI provider failed with HTTP ${response.status}: ${await response.text()}`);
    }

    const payload = await response.json() as GeminiResponse;
    const blockReason = payload.promptFeedback?.blockReason;
    if (blockReason) {
      throw new Error(`Gemini VPI provider blocked the prompt: ${blockReason}`);
    }

    const candidate = payload.candidates?.[0];
    const parts = candidate?.content?.parts ?? [];
    const textBlocks = parts.filter(isGeminiTextPart);
    const joined = textBlocks.map((block) => block.text ?? '').join('\n').trim();
    if (joined.length === 0) {
      const finishReason = candidate?.finishReason ?? 'unknown';
      throw new Error(`Gemini VPI provider returned no text content (finishReason=${finishReason})`);
    }
    return joined;
  }
}

function geminiRequestBody(
  imagePart: Awaited<ReturnType<typeof toGeminiImagePart>>,
  text: string,
  schema: JsonSchema,
  maxTokens: number,
  schemaMode: 'responseFormat' | 'responseSchema',
): Record<string, unknown> {
  return {
    contents: [
      {
        role: 'user',
        parts: [
          imagePart,
          { text },
        ],
      },
    ],
    generationConfig: schemaMode === 'responseFormat'
      ? {
          maxOutputTokens: maxTokens,
          temperature: 0.2,
          responseFormat: {
            text: {
              mimeType: 'application/json',
              schema,
            },
          },
        }
      : {
          maxOutputTokens: maxTokens,
          temperature: 0.2,
          responseMimeType: 'application/json',
          responseSchema: stripUnsupportedRestSchemaFields(schema),
        },
  };
}

function stripUnsupportedRestSchemaFields(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(stripUnsupportedRestSchemaFields);
  if (typeof value !== 'object' || value === null) return value;

  return Object.fromEntries(Object.entries(value).flatMap(([key, item]) => {
    if (key === 'additionalProperties') return [];
    return [[key, stripUnsupportedRestSchemaFields(item)]];
  }));
}

function selectModelForQuality(quality: 'high' | 'budget'): string {
  if (quality === 'high') {
    return process.env.INGEST_GEMINI_MODEL_HIGH ?? GEMINI_MODEL_LADDER.high;
  }
  return process.env.INGEST_GEMINI_MODEL_BUDGET ?? GEMINI_MODEL_LADDER.budget;
}

function readMaxTokensFromEnv(): number {
  const raw = process.env.INGEST_GEMINI_MAX_TOKENS;
  if (raw === undefined) return 16384;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    throw new Error(`INGEST_GEMINI_MAX_TOKENS must be a positive integer; got ${raw}`);
  }
  return parsed;
}

function contextBlock(context: SemanticPromptContext): string {
  return [
    '<context>',
    context.movement_id ? `movement_id: ${context.movement_id}` : undefined,
    context.pose_id ? `pose_id: ${context.pose_id}` : undefined,
    context.nearby_pose_ids ? `nearby_pose_ids: ${context.nearby_pose_ids.join(', ')}` : undefined,
    '</context>',
  ].filter((line): line is string => line !== undefined).join('\n');
}

function highQualityCorrectionPrompt(context: HighQualityCorrectionContext): string {
  return [
    'You are the high-quality Visual Pose Ingest correction stage for Capoeira Studio.',
    'Correct the draft 15-joint pose and semantic fields so the rendered pose matches the source image while preserving the visible person\'s relative proportions.',
    'Pay special attention to height envelope, torso length/slope, hip width, upper/lower leg lengths, arm reach, one-hand support, and major negative-space shapes.',
    reviewFocusLine(context),
    'Return deterministic JSON that matches the supplied schema. Do not write prose outside JSON.',
    contextBlock({ movement_id: context.movement_id, pose_id: context.pose_id }),
    '<current_semantic_fields>',
    JSON.stringify(context.semantic, null, 2),
    '</current_semantic_fields>',
    '<draft_pose_compact>',
    JSON.stringify(compactPoseForPrompt(context.draft_pose)),
    '</draft_pose_compact>',
    '<proportion_report>',
    JSON.stringify(compactProportionReportForPrompt(context.proportion_report)),
    '</proportion_report>',
  ].join('\n');
}

function previewCritiquePrompt(context: PreviewCritiqueContext): string {
  return [
    'You are the final high-quality Visual Pose Ingest preview reviewer for Capoeira Studio.',
    'Compare the source image with the rendered preview SVG and return either accept or a bounded joint-delta patch.',
    'Critique form and proportions: height envelope, source leg length, knee/ankle reach, torso slope, support hand, free arm reach, and major negative-space shapes.',
    reviewFocusLine(context),
    'Use patch only for minor deltas; each axis delta must stay within +/-0.35 project-space units.',
    'Return deterministic JSON that matches the supplied schema. Do not write prose outside JSON.',
    contextBlock({ movement_id: context.movement_id, pose_id: context.pose_id }),
    '<corrected_pose>',
    JSON.stringify(context.corrected_pose, null, 2),
    '</corrected_pose>',
    '<corrected_preview_svg>',
    context.corrected_preview_svg,
    '</corrected_preview_svg>',
    '<proportion_report>',
    JSON.stringify(context.proportion_report, null, 2),
    '</proportion_report>',
  ].join('\n');
}

function compactPoseForPrompt(pose: { joints?: unknown; body?: unknown; angles?: unknown; description?: unknown }): Record<string, unknown> {
  return {
    joints: pose.joints,
    body: pose.body,
    angles: pose.angles,
    description: pose.description,
  };
}

function compactProportionReportForPrompt(report: HighQualityCorrectionContext['proportion_report']): Record<string, unknown> {
  return {
    contract: report.contract,
    source: report.source,
    initial_project_space: report.initial_project_space,
    corrected_project_space: report.corrected_project_space,
    ratio_checks: report.ratio_checks,
  };
}

function reviewFocusLine(context: HighQualityCorrectionContext | PreviewCritiqueContext): string | undefined {
  if (context.review_focus) return `Task-specific review focus: ${context.review_focus}`;
  if (context.movement_id === 'beija_flor') {
    return 'Task-specific review focus for Beija-flor CP3: the figure-left hand is the planted support hand and the figure-right hand is tucked/free near the chest. Preserve the strong existing CP3 silhouette while mapping the hands. The figure-left leg appears on viewer-right in the source image and must stay straighter and longer after normalization, not shortened into a stubby chamber.';
  }
  return undefined;
}

async function toGeminiImagePart(image: ImageSource): Promise<{
  inline_data: { mime_type: string; data: string };
}> {
  const data = await readFile(image.image_path);
  return {
    inline_data: {
      mime_type: image.media_type ?? inferMediaType(image.image_path),
      data: data.toString('base64'),
    },
  };
}

function inferMediaType(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === '.png') return 'image/png';
  if (ext === '.gif') return 'image/gif';
  if (ext === '.webp') return 'image/webp';
  return 'image/jpeg';
}

function isGeminiTextPart(value: unknown): value is GeminiPart {
  return typeof value === 'object'
    && value !== null
    && typeof (value as { text?: unknown }).text === 'string';
}

function parseJsonObject(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch (directError) {
    const start = text.indexOf('{');
    const end = text.lastIndexOf('}');
    if (start >= 0 && end > start) {
      const candidate = text.slice(start, end + 1);
      try {
        return JSON.parse(candidate);
      } catch (candidateError) {
        throw new Error([
          `VPI provider response contained malformed JSON object (length=${candidate.length}).`,
          `Direct parse error: ${directError instanceof Error ? directError.message : String(directError)}.`,
          `Object parse error: ${candidateError instanceof Error ? candidateError.message : String(candidateError)}.`,
          `Response excerpt: ${candidate.slice(0, 1200)}...${candidate.slice(-300)}`,
        ].join(' '));
      }
    }
    throw new Error(`VPI provider response did not contain a JSON object (length=${text.length}): ${text.slice(0, 500)}...${text.slice(-100)}`);
  }
}
