import { readFile } from 'node:fs/promises';
import path from 'node:path';

export type PromptId = 'vpi-semantic-fields' | 'vpi-geometry-from-illustration' | 'vpi-landmarks-33';

export type PromptSpec = {
  id: PromptId;
  version: number;
  path: string;
  content: string;
  body: string;
};

export async function loadPromptSpec(id: PromptId): Promise<PromptSpec> {
  const promptPath = path.resolve(process.cwd(), 'specs/prompts', `${id}.md`);
  const content = await readFile(promptPath, 'utf8');
  const frontMatter = parseFrontMatter(content, promptPath);
  const version = readVersion(frontMatter, promptPath);

  return {
    id,
    version,
    path: promptPath,
    content,
    body: content.slice(frontMatter.raw.length),
  };
}

function parseFrontMatter(content: string, promptPath: string): { raw: string; text: string } {
  const match = /^---\n([\s\S]*?)\n---\n?/.exec(content);
  if (!match) {
    throw new Error(`${promptPath} must start with YAML front matter`);
  }
  return { raw: match[0], text: match[1] ?? '' };
}

function readVersion(frontMatter: { text: string }, promptPath: string): number {
  const match = /^version:\s*(\d+)\s*$/m.exec(frontMatter.text);
  if (!match) {
    throw new Error(`${promptPath} front matter must include version: <number>`);
  }
  return Number.parseInt(match[1] ?? '', 10);
}
