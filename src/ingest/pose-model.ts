import { access, readFile } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import type { Vec3 } from '../domain/types.js';
import type { ImageSource, LandmarkSample } from './types.js';
import { fail, parseVec3, readRecord } from './validation.js';

const execFileAsync = promisify(execFile);
const BLAZEPOSE_LANDMARK_COUNT = 33;

export type PoseModelOptions = {
  landmarksJsonPath?: string;
  command?: string;
};

export async function runPoseModel(image: ImageSource, options: PoseModelOptions = {}): Promise<LandmarkSample> {
  const sidecarPath = options.landmarksJsonPath ?? await findSidecar(`${image.image_path}.landmarks.json`);
  if (sidecarPath) {
    return parseLandmarkSample(JSON.parse(await readFile(sidecarPath, 'utf8')));
  }

  const command = options.command ?? process.env.INGEST_POSE_MODEL_COMMAND;
  if (!command) {
    throw new Error(
      `No pose-model landmark sidecar found for ${image.image_path}; set INGEST_POSE_MODEL_COMMAND for live pose-model extraction`,
    );
  }

  const { stdout } = await execFileAsync(command, [image.image_path], { maxBuffer: 1024 * 1024 * 4 });
  return parseLandmarkSample(JSON.parse(stdout));
}

export function parseLandmarkSample(value: unknown): LandmarkSample {
  const record = readRecord(value, 'landmark_sample');
  const landmarksValue = record.landmarks;
  const confidenceValue = record.confidence;
  if (!Array.isArray(landmarksValue)) fail('landmark_sample.landmarks', 'must be an array');
  if (!Array.isArray(confidenceValue)) fail('landmark_sample.confidence', 'must be an array');
  if (landmarksValue.length !== BLAZEPOSE_LANDMARK_COUNT) {
    fail('landmark_sample.landmarks', `must contain ${BLAZEPOSE_LANDMARK_COUNT} BlazePose landmarks`);
  }
  if (confidenceValue.length !== BLAZEPOSE_LANDMARK_COUNT) {
    fail('landmark_sample.confidence', `must contain ${BLAZEPOSE_LANDMARK_COUNT} confidence values`);
  }

  return {
    landmarks: landmarksValue.map((item, index) => parseVec3(item, `landmark_sample.landmarks[${index}]`)),
    confidence: confidenceValue.map((item, index) => {
      if (typeof item !== 'number' || !Number.isFinite(item) || item < 0 || item > 1) {
        fail(`landmark_sample.confidence[${index}]`, 'must be a number in [0, 1]');
      }
      return item;
    }),
  };
}

async function findSidecar(filePath: string): Promise<string | undefined> {
  try {
    await access(filePath);
    return filePath;
  } catch {
    return undefined;
  }
}

export function meanConfidence(sample: LandmarkSample): number {
  return sample.confidence.reduce((sum, value) => sum + value, 0) / sample.confidence.length;
}

export function landmarkAt(sample: LandmarkSample, index: number, path: string): Vec3 {
  const landmark = sample.landmarks[index];
  if (!landmark) fail(path, 'is missing from landmark sample');
  return landmark;
}

export function confidenceAt(sample: LandmarkSample, index: number): number {
  return sample.confidence[index] ?? 0;
}
