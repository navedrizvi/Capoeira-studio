import type { JointName } from '../domain/types.js';
import { JOINT_NAMES } from '../domain/types.js';
import type { IllustrationGeometryFields, ImageSource } from './types.js';
import type { SemanticPromptContext, VisionLLM } from './llm-semantic.js';
import { loadPromptSpec } from './prompts.js';
import {
  fail,
  parseVec3,
  readEnum,
  readRecord,
  readString,
} from './validation.js';

export const GEOMETRY_PROMPT_ID = 'vpi-geometry-from-illustration';

export interface GeometryVisionLLM extends VisionLLM {
  describeGeometry(image: ImageSource, context: SemanticPromptContext): Promise<Record<JointName, { x: number; y: number; z: number }>>;
}

export async function loadGeometryPrompt() {
  return loadPromptSpec(GEOMETRY_PROMPT_ID);
}

export function parseIllustrationGeometry(value: unknown): IllustrationGeometryFields {
  const record = readRecord(value, 'illustration_geometry');
  readEnum(readString(record, 'ingest_method', 'illustration_geometry'), ['llm_geometry'], 'illustration_geometry.ingest_method');
  const jointsRecord = readRecord(record.joints, 'illustration_geometry.joints');
  const unknownJoints = Object.keys(jointsRecord).filter((key) => !JOINT_NAMES.includes(key as JointName));
  if (unknownJoints.length > 0) {
    fail('illustration_geometry.joints', `has unknown joints: ${unknownJoints.join(', ')}`);
  }

  const joints = Object.fromEntries(JOINT_NAMES.map((jointName) => {
    if (!(jointName in jointsRecord)) {
      fail(`illustration_geometry.joints.${jointName}`, 'is required');
    }
    return [jointName, parseVec3(jointsRecord[jointName], `illustration_geometry.joints.${jointName}`)];
  })) as Record<JointName, { x: number; y: number; z: number }>;

  return {
    ingest_method: 'llm_geometry',
    joints,
  };
}
