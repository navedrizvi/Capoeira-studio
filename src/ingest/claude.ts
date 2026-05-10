import { readFile } from 'node:fs/promises';
import path from 'node:path';
import type { JointName } from '../domain/types.js';
import type { ImageSource, SemanticFields } from './types.js';
import type { GeometryVisionLLM } from './llm-geometry.js';
import type { SemanticPromptContext, VisionLLM } from './llm-semantic.js';
import { loadGeometryPrompt, parseIllustrationGeometry } from './llm-geometry.js';
import { loadSemanticPrompt, parseSemanticFields } from './llm-semantic.js';

type FetchLike = typeof fetch;

export type ClaudeVisionLLMOptions = {
  apiKey?: string;
  model?: string;
  endpoint?: string;
  maxTokens?: number;
  fetchImpl?: FetchLike;
};

type ClaudeTextBlock = {
  type: 'text';
  text: string;
};

type ClaudeMessageResponse = {
  content?: unknown;
};

export class ClaudeVisionLLM implements VisionLLM, GeometryVisionLLM {
  private readonly apiKey: string | undefined;
  private readonly model: string;
  private readonly endpoint: string;
  private readonly maxTokens: number;
  private readonly fetchImpl: FetchLike;

  constructor(options: ClaudeVisionLLMOptions = {}) {
    this.apiKey = options.apiKey ?? process.env.INGEST_LLM_API_KEY;
    this.model = options.model ?? process.env.INGEST_LLM_MODEL ?? 'claude-sonnet-4-5';
    this.endpoint = options.endpoint ?? process.env.INGEST_LLM_ENDPOINT ?? 'https://api.anthropic.com/v1/messages';
    this.maxTokens = options.maxTokens ?? 2048;
    this.fetchImpl = options.fetchImpl ?? fetch;
  }

  async describe(image: ImageSource, context: SemanticPromptContext): Promise<SemanticFields> {
    const prompt = await loadSemanticPrompt();
    const raw = await this.callClaude(image, [
      prompt.body,
      '',
      'Return only the JSON object for the semantic fields.',
      contextBlock(context),
    ].join('\n'));
    return parseSemanticFields(parseJsonObject(raw));
  }

  async describeGeometry(image: ImageSource, context: SemanticPromptContext): Promise<Record<JointName, { x: number; y: number; z: number }>> {
    const prompt = await loadGeometryPrompt();
    const raw = await this.callClaude(image, [
      prompt.body,
      '',
      'Return only the JSON object for the illustration geometry.',
      contextBlock(context),
    ].join('\n'));
    return parseIllustrationGeometry(parseJsonObject(raw)).joints;
  }

  private async callClaude(image: ImageSource, text: string): Promise<string> {
    if (!this.apiKey) {
      throw new Error('INGEST_LLM_API_KEY is required for live VPI LLM calls');
    }

    const imageBlock = await toClaudeImageBlock(image);
    const response = await this.fetchImpl(this.endpoint, {
      method: 'POST',
      headers: {
        'anthropic-version': '2023-06-01',
        'content-type': 'application/json',
        'x-api-key': this.apiKey,
      },
      body: JSON.stringify({
        model: this.model,
        max_tokens: this.maxTokens,
        messages: [
          {
            role: 'user',
            content: [
              imageBlock,
              { type: 'text', text },
            ],
          },
        ],
      }),
    });

    if (!response.ok) {
      throw new Error(`Claude VPI provider failed with HTTP ${response.status}: ${await response.text()}`);
    }

    const payload = await response.json() as ClaudeMessageResponse;
    const textBlocks = Array.isArray(payload.content)
      ? payload.content.filter(isClaudeTextBlock)
      : [];
    const joined = textBlocks.map((block) => block.text).join('\n').trim();
    if (joined.length === 0) {
      throw new Error('Claude VPI provider returned no text content');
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

async function toClaudeImageBlock(image: ImageSource): Promise<{
  type: 'image';
  source: { type: 'base64'; media_type: string; data: string };
}> {
  const data = await readFile(image.image_path);
  return {
    type: 'image',
    source: {
      type: 'base64',
      media_type: image.media_type ?? inferMediaType(image.image_path),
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

function isClaudeTextBlock(value: unknown): value is ClaudeTextBlock {
  return typeof value === 'object'
    && value !== null
    && (value as { type?: unknown }).type === 'text'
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
    throw new Error(`VPI provider response did not contain a JSON object: ${text.slice(0, 120)}`);
  }
}
