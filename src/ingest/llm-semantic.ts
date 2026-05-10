import type {
  BodyPart,
  GingaSide,
  MovementAction,
  PoseMarker,
  PoseMarkerKind,
  PoseRole,
  Stance,
  StanceId,
} from '../domain/types.js';
import { ACTION_VOCABULARY } from '../domain/types.js';
import type { PoseDescription } from '../authoring/types.js';
import type { ImageSource, SemanticFields } from './types.js';
import { loadPromptSpec } from './prompts.js';
import {
  fail,
  readEnum,
  readOptionalString,
  readRecord,
  readString,
  readStringArray,
} from './validation.js';

export const SEMANTIC_PROMPT_ID = 'vpi-semantic-fields';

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

export type SemanticPromptContext = {
  movement_id?: string;
  pose_id?: string;
  nearby_pose_ids?: readonly string[];
};

export interface VisionLLM {
  describe(image: ImageSource, context: SemanticPromptContext): Promise<SemanticFields>;
}

export async function loadSemanticPrompt() {
  return loadPromptSpec(SEMANTIC_PROMPT_ID);
}

export function parseSemanticFields(value: unknown): SemanticFields {
  const record = readRecord(value, 'semantic_fields');
  const action = readEnum(readString(record, 'action', 'semantic_fields'), MOVEMENT_ACTIONS, 'semantic_fields.action');
  const phase = ACTION_VOCABULARY[action].phase;
  const providedPhase = readOptionalString(record, 'phase', 'semantic_fields');
  if (providedPhase !== undefined && providedPhase !== phase) {
    fail('semantic_fields.phase', `must match action ${action}'s phase (${phase})`);
  }

  return {
    role: readEnum(readString(record, 'role', 'semantic_fields'), POSE_ROLES, 'semantic_fields.role'),
    stance: parseStance(record.stance, 'semantic_fields.stance'),
    action,
    phase,
    label: readString(record, 'label', 'semantic_fields'),
    markers: parseMarkers(record.markers, 'semantic_fields.markers'),
    ground_contacts: parseBodyParts(record.ground_contacts, 'semantic_fields.ground_contacts'),
    description: parseDescription(record.description, 'semantic_fields.description'),
  };
}

function parseStance(value: unknown, path: string): Stance {
  if (typeof value === 'string') {
    return stanceFromId(readEnum(value, STANCE_IDS, path));
  }

  const record = readRecord(value, path);
  const id = readEnum(readString(record, 'id', path), STANCE_IDS, `${path}.id`);
  const gingaSide = readOptionalString(record, 'ginga_side', path);

  if (id === 'rlb' && gingaSide !== 'right_back') {
    fail(`${path}.ginga_side`, 'must be right_back for rlb');
  }
  if (id === 'llb' && gingaSide !== 'left_back') {
    fail(`${path}.ginga_side`, 'must be left_back for llb');
  }
  if (id !== 'rlb' && id !== 'llb' && gingaSide !== undefined) {
    fail(`${path}.ginga_side`, 'is only allowed for rlb or llb');
  }
  if (gingaSide !== undefined) {
    return {
      id,
      ginga_side: readEnum(gingaSide, GINGA_SIDES, `${path}.ginga_side`),
    };
  }
  return { id };
}

function stanceFromId(id: StanceId): Stance {
  if (id === 'rlb') return { id, ginga_side: 'right_back' };
  if (id === 'llb') return { id, ginga_side: 'left_back' };
  return { id };
}

function parseMarkers(value: unknown, path: string): PoseMarker[] {
  if (!Array.isArray(value)) fail(path, 'must be an array');
  return value.map((item, index) => {
    const markerPath = `${path}[${index}]`;
    const record = readRecord(item, markerPath);
    const kind = readEnum(readString(record, 'kind', markerPath), POSE_MARKER_KINDS, `${markerPath}.kind`);
    const label = readOptionalString(record, 'label', markerPath);
    const notes = readOptionalString(record, 'notes', markerPath);
    return {
      kind,
      ...(label === undefined ? {} : { label }),
      ...(notes === undefined ? {} : { notes }),
    };
  });
}

function parseBodyParts(value: unknown, path: string): BodyPart[] {
  if (!Array.isArray(value)) fail(path, 'must be an array');
  return value.map((item, index) => readEnum(item, BODY_PARTS, `${path}[${index}]`));
}

function parseDescription(value: unknown, path: string): PoseDescription {
  const record = readRecord(value, path);
  const landmarks = record.landmarks === undefined ? undefined : readStringArray(record, 'landmarks', path);
  return {
    body_shape: readString(record, 'body_shape', path),
    weight: readEnum(readString(record, 'weight', path), DESCRIPTION_WEIGHTS, `${path}.weight`),
    facing: readEnum(readString(record, 'facing', path), DESCRIPTION_FACING, `${path}.facing`),
    ...(landmarks === undefined ? {} : { landmarks }),
  };
}
