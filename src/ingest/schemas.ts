import { ACTION_VOCABULARY, JOINT_NAMES } from '../domain/types.js';
import type {
  BodyPart,
  GingaSide,
  MovementAction,
  PoseMarkerKind,
  PoseRole,
  StanceId,
} from '../domain/types.js';
import type { PoseDescription } from '../authoring/types.js';

export type JsonSchema = {
  readonly [key: string]: unknown;
};

const POSE_ROLES = [
  'aerial_entry',
  'aerial_exit',
  'aerial_inversion',
  'entry_tilt',
  'evasion',
  'exit_tilt',
  'ginga_stance',
  'inversion',
  'kick_follow_through',
  'kick_peak',
  'kick_prepare',
  'kick_recovery',
  'kick_start',
  'one_hand_exit',
  'one_hand_inversion',
  'start_exit',
  'step_back',
  'step_exit',
  'step_feint',
] as const satisfies readonly PoseRole[];

const STANCE_IDS = ['rlb', 'llb', 'cocorinha', 'esquiva_lado', 'transient'] as const satisfies readonly StanceId[];
const GINGA_SIDES = ['left_back', 'right_back'] as const satisfies readonly GingaSide[];
const BODY_PARTS = ['head', 'left_hand', 'right_hand', 'left_foot', 'right_foot', 'left_knee', 'right_knee', 'pelvis'] as const satisfies readonly BodyPart[];
const POSE_MARKER_KINDS = ['optional', 'variation'] as const satisfies readonly PoseMarkerKind[];
const DESCRIPTION_WEIGHTS = ['left_foot', 'right_foot', 'both_feet', 'hands', 'transient'] as const satisfies readonly PoseDescription['weight'][];
const DESCRIPTION_FACING = ['forward', 'left', 'right', 'inverted'] as const satisfies readonly PoseDescription['facing'][];
const MOVEMENT_ACTIONS = Object.keys(ACTION_VOCABULARY) as MovementAction[];

const vec3Schema = {
  type: 'object',
  additionalProperties: false,
  properties: {
    x: { type: 'number' },
    y: { type: 'number' },
    z: { type: 'number' },
  },
  required: ['x', 'y', 'z'],
} as const satisfies JsonSchema;

const jointRecordSchema = {
  type: 'object',
  additionalProperties: false,
  properties: Object.fromEntries(JOINT_NAMES.map((jointName) => [jointName, vec3Schema])),
  required: [...JOINT_NAMES],
} as const satisfies JsonSchema;

export const SEMANTIC_FIELDS_JSON_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  properties: {
    role: { type: 'string', enum: [...POSE_ROLES] },
    stance: {
      type: 'object',
      additionalProperties: false,
      properties: {
        id: { type: 'string', enum: [...STANCE_IDS] },
        ginga_side: { type: 'string', enum: [...GINGA_SIDES] },
      },
      required: ['id'],
    },
    action: { type: 'string', enum: [...MOVEMENT_ACTIONS] },
    phase: { type: 'string', enum: ['entry', 'setup', 'load', 'peak', 'impact', 'recovery', 'exit'] },
    label: { type: 'string' },
    markers: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        properties: {
          kind: { type: 'string', enum: [...POSE_MARKER_KINDS] },
          label: { type: 'string' },
          notes: { type: 'string' },
        },
        required: ['kind'],
      },
    },
    ground_contacts: {
      type: 'array',
      items: { type: 'string', enum: [...BODY_PARTS] },
    },
    description: {
      type: 'object',
      additionalProperties: false,
      properties: {
        body_shape: { type: 'string' },
        weight: { type: 'string', enum: [...DESCRIPTION_WEIGHTS] },
        facing: { type: 'string', enum: [...DESCRIPTION_FACING] },
        landmarks: {
          type: 'array',
          items: { type: 'string' },
        },
      },
      required: ['body_shape', 'weight', 'facing'],
    },
  },
  required: ['role', 'stance', 'action', 'label', 'markers', 'ground_contacts', 'description'],
} as const satisfies JsonSchema;

export const ILLUSTRATION_GEOMETRY_JSON_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  properties: {
    ingest_method: { type: 'string', enum: ['llm_geometry'] },
    joints: jointRecordSchema,
  },
  required: ['ingest_method', 'joints'],
} as const satisfies JsonSchema;

export const LANDMARKS_33_JSON_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  properties: {
    landmarks: {
      type: 'array',
      minItems: 33,
      maxItems: 33,
      items: {
        type: 'array',
        minItems: 3,
        maxItems: 3,
        items: { type: 'number' },
      },
    },
    confidence: {
      type: 'array',
      minItems: 33,
      maxItems: 33,
      items: {
        type: 'number',
        minimum: 0,
        maximum: 1,
      },
    },
  },
  required: ['landmarks', 'confidence'],
} as const satisfies JsonSchema;

export const HIGH_QUALITY_CORRECTION_JSON_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  properties: {
    semantic_fields: SEMANTIC_FIELDS_JSON_SCHEMA,
    joints: jointRecordSchema,
    notes: {
      type: 'array',
      items: { type: 'string' },
    },
  },
  required: ['semantic_fields', 'joints', 'notes'],
} as const satisfies JsonSchema;

export const PREVIEW_CRITIQUE_JSON_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  properties: {
    decision: { type: 'string', enum: ['accept', 'patch'] },
    reasons: {
      type: 'array',
      items: { type: 'string' },
    },
    checks: {
      type: 'object',
      additionalProperties: false,
      properties: {
        height_envelope: { type: 'string', enum: ['match', 'minor_delta', 'needs_patch'] },
        leg_length: { type: 'string', enum: ['match', 'minor_delta', 'needs_patch'] },
        knee_ankle_reach: { type: 'string', enum: ['match', 'minor_delta', 'needs_patch'] },
        support_hand: { type: 'string', enum: ['match', 'minor_delta', 'needs_patch'] },
        torso_tilt: { type: 'string', enum: ['match', 'minor_delta', 'needs_patch'] },
        arm_reach: { type: 'string', enum: ['match', 'minor_delta', 'needs_patch'] },
        negative_space: { type: 'string', enum: ['match', 'minor_delta', 'needs_patch'] },
      },
      required: [
        'height_envelope',
        'leg_length',
        'knee_ankle_reach',
        'support_hand',
        'torso_tilt',
        'arm_reach',
        'negative_space',
      ],
    },
    joint_deltas: {
      type: 'object',
      additionalProperties: {
        type: 'object',
        additionalProperties: false,
        properties: {
          x: { type: 'number' },
          y: { type: 'number' },
          z: { type: 'number' },
        },
      },
    },
  },
  required: ['decision', 'reasons', 'checks'],
} as const satisfies JsonSchema;

