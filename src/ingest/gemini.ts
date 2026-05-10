import { readFile } from 'node:fs/promises';
import path from 'node:path';
import type { JointName } from '../domain/types.js';
import type { ImageSource, LandmarkSample, LandmarkVisionLLM, SemanticFields } from './types.js';
import type { GeometryVisionLLM } from './llm-geometry.js';
import type { SemanticPromptContext, VisionLLM } from './llm-semantic.js';
import { loadGeometryPrompt, parseIllustrationGeometry } from './llm-geometry.js';
import { loadSemanticPrompt, parseSemanticFields } from './llm-semantic.js';
import { loadPromptSpec } from './prompts.js';
import { parseLandmarkSample } from './pose-model.js';

type FetchLike = typeof fetch;

export type GeminiVisionLLMOptions = {
  apiKey?: string;
  model?: string;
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

/**
 * Google Gemini (Google AI Studio / Generative Language API) implementation
 * of the VPI vision provider contract.
 *
 * Auth: set `INGEST_GEMINI_API_KEY` (preferred) or Google's conventional
 * `GEMINI_API_KEY`. A free-tier key can be minted at https://aistudio.google.com.
 *
 * Model: defaults to `gemini-2.5-pro`. Override with `INGEST_GEMINI_MODEL`
 * (e.g. `gemini-2.5-flash` for cheaper/faster iteration, `gemini-3-pro` if
 * available in the caller's project).
 *
 * The provider requests JSON-only output via `generationConfig.response_mime_type`,
 * mirroring the Claude provider's "return only the JSON object" discipline.
 */
export class GeminiVisionLLM implements VisionLLM, GeometryVisionLLM, LandmarkVisionLLM {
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
      ?? 'gemini-flash-latest';
    this.endpoint = options.endpoint
      ?? process.env.INGEST_GEMINI_ENDPOINT
      ?? 'https://generativelanguage.googleapis.com/v1beta/models';
    this.maxTokens = options.maxTokens ?? 4096;
    this.fetchImpl = options.fetchImpl ?? fetch;
  }

  async describe(image: ImageSource, context: SemanticPromptContext): Promise<SemanticFields> {
    const prompt = await loadSemanticPrompt();
    const raw = await this.callGemini(image, [
      prompt.body,
      '',
      'Return only the JSON object for the semantic fields. Do not wrap it in markdown, prose, or code fences.',
      contextBlock(context),
    ].join('\n'));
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
    ].join('\n'));
    return parseIllustrationGeometry(parseJsonObject(raw)).joints;
  }

  async detectLandmarks(image: ImageSource): Promise<LandmarkSample> {
    const prompt = await loadPromptSpec('vpi-landmarks-33');
    const raw = await this.callGemini(image, [
      prompt.body,
      '',
      'Return only the JSON object for the 33 landmarks. Do not wrap it in markdown, prose, or code fences.',
    ].join('\n'));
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

  private async callGemini(image: ImageSource, text: string): Promise<string> {
    if (!this.apiKey) {
      throw new Error('INGEST_GEMINI_API_KEY (or GEMINI_API_KEY) is required for live VPI Gemini calls');
    }

    const imagePart = await toGeminiImagePart(image);
    const url = `${this.endpoint.replace(/\/$/, '')}/${this.model}:generateContent`;
    const response = await this.fetchImpl(url, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-goog-api-key': this.apiKey,
      },
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [
              imagePart,
              { text },
            ],
          },
        ],
        generationConfig: {
          maxOutputTokens: this.maxTokens,
          temperature: 0.2,
        },
      }),
    });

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

function contextBlock(context: SemanticPromptContext): string {
  return [
    '<context>',
    context.movement_id ? `movement_id: ${context.movement_id}` : undefined,
    context.pose_id ? `pose_id: ${context.pose_id}` : undefined,
    context.nearby_pose_ids ? `nearby_pose_ids: ${context.nearby_pose_ids.join(', ')}` : undefined,
    '</context>',
  ].filter((line): line is string => line !== undefined).join('\n');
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
  } catch {
    const start = text.indexOf('{');
    const end = text.lastIndexOf('}');
    if (start >= 0 && end > start) {
      return JSON.parse(text.slice(start, end + 1));
    }
    throw new Error(`VPI provider response did not contain a JSON object (length=${text.length}): ${text.slice(0, 500)}...${text.slice(-100)}`);
  }
}
