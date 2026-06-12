import type { JointName, Vec3 } from '../domain/types.js';
import { JOINT_NAMES } from '../domain/types.js';
import type { AuthoredPoseAtom } from '../authoring/types.js';
import type { ImageSource, SemanticFields } from './types.js';
import { parseSemanticFields } from './llm-semantic.js';
import { fail, isRecord, parseVec3, readEnum, readRecord, readStringArray } from './validation.js';

const CRITIQUE_DELTA_LIMIT = 0.35;
const CRITIQUE_DECISIONS = ['accept', 'patch'] as const;
const CRITIQUE_CHECK_RESULTS = ['match', 'minor_delta', 'needs_patch'] as const;
const PROPORTION_REPORT_VERSION = 1;

export type QualityMode = 'standard' | 'high';

export type ProportionMeasurements = {
  height_envelope: {
    min_x: number;
    max_x: number;
    min_y: number;
    max_y: number;
    width: number;
    height: number;
  };
  torso_length: number;
  hip_width: number;
  shoulder_width: number;
  left_upper_leg: number;
  left_lower_leg: number;
  right_upper_leg: number;
  right_lower_leg: number;
  left_leg_length: number;
  right_leg_length: number;
  left_upper_arm: number;
  left_forearm: number;
  right_upper_arm: number;
  right_forearm: number;
  left_arm_length: number;
  right_arm_length: number;
  torso_axis_degrees: number;
  shoulder_axis_degrees: number;
  hip_axis_degrees: number;
  major_silhouette_axis_degrees: number;
};

export type SourceProportionReport = {
  version: number;
  contract: string;
  source: ProportionMeasurements;
  initial_project_space: ProportionMeasurements;
  corrected_project_space?: ProportionMeasurements;
  ratio_checks: Record<string, number>;
  notes: string[];
};

export type HighQualityCorrection = {
  semantic: SemanticFields;
  joints: Record<JointName, Vec3>;
  notes: string[];
};

export type PreviewCritique = {
  decision: 'accept' | 'patch';
  reasons: string[];
  checks: {
    height_envelope: CritiqueCheckResult;
    leg_length: CritiqueCheckResult;
    knee_ankle_reach: CritiqueCheckResult;
    support_hand: CritiqueCheckResult;
    torso_tilt: CritiqueCheckResult;
    arm_reach: CritiqueCheckResult;
    negative_space: CritiqueCheckResult;
  };
  joint_deltas?: Partial<Record<JointName, Partial<Vec3>>>;
};

export type CritiqueCheckResult = (typeof CRITIQUE_CHECK_RESULTS)[number];

export type HighQualityCorrectionContext = {
  movement_id: string;
  pose_id: string;
  review_focus?: string;
  semantic: SemanticFields;
  draft_pose: AuthoredPoseAtom;
  draft_preview_svg: string;
  proportion_report: SourceProportionReport;
};

export type PreviewCritiqueContext = {
  movement_id: string;
  pose_id: string;
  review_focus?: string;
  corrected_pose: AuthoredPoseAtom;
  corrected_preview_svg: string;
  proportion_report: SourceProportionReport;
};

export interface HighQualityReviewVisionLLM {
  correctHighQualityPose(image: ImageSource, context: HighQualityCorrectionContext): Promise<HighQualityCorrection>;
  critiqueHighQualityPose(image: ImageSource, context: PreviewCritiqueContext): Promise<PreviewCritique>;
}

export function parseHighQualityCorrection(value: unknown): HighQualityCorrection {
  const record = readRecord(value, 'high_quality_correction');
  const semanticValue = record.semantic_fields ?? record.semantic;
  if (semanticValue === undefined) fail('high_quality_correction.semantic_fields', 'is required');

  const jointsValue = record.joints ?? (isRecord(record.illustration_geometry) ? record.illustration_geometry.joints : undefined);
  if (jointsValue === undefined) fail('high_quality_correction.joints', 'is required');

  const notes = record.notes === undefined ? [] : readStringArray(record, 'notes', 'high_quality_correction');
  return {
    semantic: parseSemanticFields(semanticValue),
    joints: parseJointRecord(jointsValue, 'high_quality_correction.joints'),
    notes,
  };
}

export function parsePreviewCritique(value: unknown): PreviewCritique {
  const record = readRecord(value, 'preview_critique');
  const decision = readEnum(record.decision, CRITIQUE_DECISIONS, 'preview_critique.decision');
  const reasons = readStringArray(record, 'reasons', 'preview_critique');
  const checks = parseCritiqueChecks(record.checks, 'preview_critique.checks');
  const jointDeltas = record.joint_deltas === undefined
    ? undefined
    : parseJointDeltas(record.joint_deltas, 'preview_critique.joint_deltas');

  if (decision === 'accept' && jointDeltas !== undefined && Object.keys(jointDeltas).length > 0) {
    fail('preview_critique.joint_deltas', 'must be absent or empty when decision is accept');
  }
  if (decision === 'patch' && (jointDeltas === undefined || Object.keys(jointDeltas).length === 0)) {
    fail('preview_critique.joint_deltas', 'must contain bounded deltas when decision is patch');
  }

  return {
    decision,
    reasons,
    checks,
    ...(jointDeltas === undefined ? {} : { joint_deltas: jointDeltas }),
  };
}

export function applyCritiquePatch(
  joints: Record<JointName, Vec3>,
  critique: PreviewCritique,
): Record<JointName, Vec3> {
  const out = cloneJoints(joints);
  if (critique.decision !== 'patch') return out;

  for (const [jointName, delta] of Object.entries(critique.joint_deltas ?? {}) as Array<[JointName, Partial<Vec3>]>) {
    out[jointName] = {
      x: out[jointName].x + (delta.x ?? 0),
      y: out[jointName].y + (delta.y ?? 0),
      z: out[jointName].z + (delta.z ?? 0),
    };
  }
  return out;
}

export function buildSourceProportionReport(input: {
  sourceJoints: Record<JointName, Vec3>;
  initialJoints: Record<JointName, Vec3>;
  correctedJoints?: Record<JointName, Vec3>;
}): SourceProportionReport {
  const source = measureProportions(input.sourceJoints);
  const initial = measureProportions(input.initialJoints);
  const corrected = input.correctedJoints === undefined ? undefined : measureProportions(input.correctedJoints);
  return {
    version: PROPORTION_REPORT_VERSION,
    contract: 'Normalize the still-image figure into Capoeira Studio project space with a uniform scale while preserving visible source proportions: height envelope, torso length, hip/shoulder width, limb lengths, torso/hip/shoulder axes, and major negative-space silhouette.',
    source,
    initial_project_space: initial,
    ...(corrected === undefined ? {} : { corrected_project_space: corrected }),
    ratio_checks: corrected === undefined
      ? compareRelativeRatios(source, initial)
      : compareRelativeRatios(source, corrected),
    notes: [
      'This is a fuzzy form-match report, not a permanent body-size lock.',
      'Later authoring tools may resize or retarget the accepted atom, but high-quality VPI should not compress long legs or flatten the source height envelope at proposal time.',
    ],
  };
}

export function measureProportions(joints: Record<JointName, Vec3>): ProportionMeasurements {
  const xs = JOINT_NAMES.map((jointName) => joints[jointName].x);
  const ys = JOINT_NAMES.map((jointName) => joints[jointName].y);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const height = maxY - minY;
  const width = maxX - minX;
  const leftUpperLeg = distance(joints.left_hip, joints.left_knee);
  const leftLowerLeg = distance(joints.left_knee, joints.left_ankle);
  const rightUpperLeg = distance(joints.right_hip, joints.right_knee);
  const rightLowerLeg = distance(joints.right_knee, joints.right_ankle);
  const leftUpperArm = distance(joints.left_shoulder, joints.left_elbow);
  const leftForearm = distance(joints.left_elbow, joints.left_wrist);
  const rightUpperArm = distance(joints.right_shoulder, joints.right_elbow);
  const rightForearm = distance(joints.right_elbow, joints.right_wrist);

  return {
    height_envelope: {
      min_x: minX,
      max_x: maxX,
      min_y: minY,
      max_y: maxY,
      width,
      height,
    },
    torso_length: distance(joints.neck, joints.pelvis),
    hip_width: distance(joints.left_hip, joints.right_hip),
    shoulder_width: distance(joints.left_shoulder, joints.right_shoulder),
    left_upper_leg: leftUpperLeg,
    left_lower_leg: leftLowerLeg,
    right_upper_leg: rightUpperLeg,
    right_lower_leg: rightLowerLeg,
    left_leg_length: leftUpperLeg + leftLowerLeg,
    right_leg_length: rightUpperLeg + rightLowerLeg,
    left_upper_arm: leftUpperArm,
    left_forearm: leftForearm,
    right_upper_arm: rightUpperArm,
    right_forearm: rightForearm,
    left_arm_length: leftUpperArm + leftForearm,
    right_arm_length: rightUpperArm + rightForearm,
    torso_axis_degrees: axisDegrees(joints.pelvis, joints.neck),
    shoulder_axis_degrees: axisDegrees(joints.left_shoulder, joints.right_shoulder),
    hip_axis_degrees: axisDegrees(joints.left_hip, joints.right_hip),
    major_silhouette_axis_degrees: Math.atan2(height, width) * 180 / Math.PI,
  };
}

function parseCritiqueChecks(value: unknown, path: string): PreviewCritique['checks'] {
  const record = readRecord(value, path);
  return {
    height_envelope: readEnum(record.height_envelope, CRITIQUE_CHECK_RESULTS, `${path}.height_envelope`),
    leg_length: readEnum(record.leg_length, CRITIQUE_CHECK_RESULTS, `${path}.leg_length`),
    knee_ankle_reach: readEnum(record.knee_ankle_reach, CRITIQUE_CHECK_RESULTS, `${path}.knee_ankle_reach`),
    support_hand: readEnum(record.support_hand, CRITIQUE_CHECK_RESULTS, `${path}.support_hand`),
    torso_tilt: readEnum(record.torso_tilt, CRITIQUE_CHECK_RESULTS, `${path}.torso_tilt`),
    arm_reach: readEnum(record.arm_reach, CRITIQUE_CHECK_RESULTS, `${path}.arm_reach`),
    negative_space: readEnum(record.negative_space, CRITIQUE_CHECK_RESULTS, `${path}.negative_space`),
  };
}

function parseJointRecord(value: unknown, path: string): Record<JointName, Vec3> {
  const record = readRecord(value, path);
  const unknownJoints = Object.keys(record).filter((key) => !JOINT_NAMES.includes(key as JointName));
  if (unknownJoints.length > 0) {
    fail(path, `has unknown joints: ${unknownJoints.join(', ')}`);
  }

  return Object.fromEntries(JOINT_NAMES.map((jointName) => {
    if (!(jointName in record)) fail(`${path}.${jointName}`, 'is required');
    return [jointName, parseVec3(record[jointName], `${path}.${jointName}`)];
  })) as Record<JointName, Vec3>;
}

function parseJointDeltas(value: unknown, path: string): Partial<Record<JointName, Partial<Vec3>>> {
  const record = readRecord(value, path);
  const unknownJoints = Object.keys(record).filter((key) => !JOINT_NAMES.includes(key as JointName));
  if (unknownJoints.length > 0) {
    fail(path, `has unknown joints: ${unknownJoints.join(', ')}`);
  }

  return Object.fromEntries(Object.entries(record).map(([jointName, rawDelta]) => {
    const deltaRecord = readRecord(rawDelta, `${path}.${jointName}`);
    const delta: Partial<Vec3> = {};
    for (const axis of ['x', 'y', 'z'] as const) {
      const valueForAxis = deltaRecord[axis];
      if (valueForAxis === undefined) continue;
      if (typeof valueForAxis !== 'number' || !Number.isFinite(valueForAxis)) {
        fail(`${path}.${jointName}.${axis}`, 'must be a finite number');
      }
      if (Math.abs(valueForAxis) > CRITIQUE_DELTA_LIMIT) {
        fail(`${path}.${jointName}.${axis}`, `must be within +/-${CRITIQUE_DELTA_LIMIT}`);
      }
      delta[axis] = valueForAxis;
    }
    return [jointName, delta];
  })) as Partial<Record<JointName, Partial<Vec3>>>;
}

function compareRelativeRatios(
  source: ProportionMeasurements,
  projectSpace: ProportionMeasurements,
): Record<string, number> {
  return {
    height_to_torso: ratio(projectSpace.height_envelope.height, projectSpace.torso_length)
      / ratio(source.height_envelope.height, source.torso_length),
    width_to_height: ratio(projectSpace.height_envelope.width, projectSpace.height_envelope.height)
      / ratio(source.height_envelope.width, source.height_envelope.height),
    left_leg_to_torso: ratio(projectSpace.left_leg_length, projectSpace.torso_length)
      / ratio(source.left_leg_length, source.torso_length),
    right_leg_to_torso: ratio(projectSpace.right_leg_length, projectSpace.torso_length)
      / ratio(source.right_leg_length, source.torso_length),
    hip_to_torso: ratio(projectSpace.hip_width, projectSpace.torso_length)
      / ratio(source.hip_width, source.torso_length),
    left_arm_to_torso: ratio(projectSpace.left_arm_length, projectSpace.torso_length)
      / ratio(source.left_arm_length, source.torso_length),
    right_arm_to_torso: ratio(projectSpace.right_arm_length, projectSpace.torso_length)
      / ratio(source.right_arm_length, source.torso_length),
  };
}

function cloneJoints(joints: Record<JointName, Vec3>): Record<JointName, Vec3> {
  return Object.fromEntries(JOINT_NAMES.map((jointName) => [jointName, { ...joints[jointName] }])) as Record<JointName, Vec3>;
}

function ratio(numerator: number, denominator: number): number {
  if (!Number.isFinite(numerator) || !Number.isFinite(denominator) || Math.abs(denominator) < 1e-9) return 0;
  return numerator / denominator;
}

function axisDegrees(from: Vec3, to: Vec3): number {
  return Math.atan2(to.y - from.y, to.x - from.x) * 180 / Math.PI;
}

function distance(a: Vec3, b: Vec3): number {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}
