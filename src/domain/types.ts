import type { Brand } from '../fp/brand.js';
import type { NonEmptyReadonlyArray } from '../fp/nonEmpty.js';

export const JOINT_NAMES = [
  'head',
  'neck',
  'left_shoulder',
  'right_shoulder',
  'left_elbow',
  'right_elbow',
  'left_wrist',
  'right_wrist',
  'pelvis',
  'left_hip',
  'right_hip',
  'left_knee',
  'right_knee',
  'left_ankle',
  'right_ankle',
] as const;

export type JointName = (typeof JOINT_NAMES)[number];

export const BONE_CONNECTIONS = [
  ['head', 'neck'],
  ['neck', 'left_shoulder'],
  ['neck', 'right_shoulder'],
  ['left_shoulder', 'left_elbow'],
  ['left_elbow', 'left_wrist'],
  ['right_shoulder', 'right_elbow'],
  ['right_elbow', 'right_wrist'],
  ['neck', 'pelvis'],
  ['pelvis', 'left_hip'],
  ['left_hip', 'left_knee'],
  ['left_knee', 'left_ankle'],
  ['pelvis', 'right_hip'],
  ['right_hip', 'right_knee'],
  ['right_knee', 'right_ankle'],
] as const satisfies readonly (readonly [JointName, JointName])[];

export type Vec3 = {
  x: number;
  y: number;
  z: number;
};

export type Vec2 = {
  x: number;
  y: number;
};

export const WORLD_FRAME = {
  x: 'right',
  y: 'up',
  z: 'toward_viewer',
  floor_y: 0,
  pelvis_origin: { x: 0, z: 0 },
} as const;

export const CANONICAL_SKELETON = {
  'head:neck': 0.22,
  'neck:left_shoulder': 0.24,
  'neck:right_shoulder': 0.24,
  'left_shoulder:left_elbow': 0.34,
  'left_elbow:left_wrist': 0.32,
  'right_shoulder:right_elbow': 0.34,
  'right_elbow:right_wrist': 0.32,
  'neck:pelvis': 1,
  'pelvis:left_hip': 0.18,
  'left_hip:left_knee': 0.52,
  'left_knee:left_ankle': 0.52,
  'pelvis:right_hip': 0.18,
  'right_hip:right_knee': 0.52,
  'right_knee:right_ankle': 0.52,
} as const satisfies Partial<Record<`${JointName}:${JointName}`, number>>;

export type CanonicalPoseId = Brand<string, 'CanonicalPoseId'>;
export type MovementId = Brand<string, 'MovementId'>;
export type RhythmId = Brand<string, 'RhythmId'>;
export type LineageId = Brand<string, 'LineageId'>;
export type TransitionId = Brand<string, 'TransitionId'>;
export type CheckpointOrdinal = Brand<number, 'CheckpointOrdinal'>;
export type FrameIndex = Brand<number, 'FrameIndex'>;
export type Degrees = Brand<number, 'Degrees'>;
export type UnitInterval = Brand<number, 'UnitInterval'>;
export type MovementPoseOrder = NonEmptyReadonlyArray<CanonicalPoseId>;
export type NonEmptyMovementRefs = NonEmptyReadonlyArray<MovementId>;

export type BodyPart =
  | 'head'
  | 'left_hand'
  | 'right_hand'
  | 'left_foot'
  | 'right_foot'
  | 'left_knee'
  | 'right_knee'
  | 'pelvis';

export type PoseRole =
  | 'aerial_entry'
  | 'aerial_exit'
  | 'aerial_inversion'
  | 'entry_tilt'
  | 'evasion'
  | 'exit_tilt'
  | 'ginga_stance'
  | 'inversion'
  | 'kick_follow_through'
  | 'kick_peak'
  | 'kick_prepare'
  | 'kick_recovery'
  | 'kick_start'
  | 'one_hand_exit'
  | 'one_hand_inversion'
  | 'start_exit'
  | 'step_back'
  | 'step_exit'
  | 'step_feint';

export type Momentum = 'creating' | 'maintaining' | 'recovering';
export type MovementKind = 'reversible_pose_function' | 'cyclic_oscillation';
export type GingaSide = 'left_back' | 'right_back';
export type StanceId = 'rlb' | 'llb' | 'cocorinha' | 'esquiva_lado' | 'transient';
export type Stance = { id: StanceId; ginga_side?: GingaSide };

export type StartEndParity = 'same' | 'opposite';
export type PoseMarkerKind = 'optional' | 'variation';

export type PoseMarker = {
  kind: PoseMarkerKind;
  label?: string;
  notes?: string;
};

export type ActionPhase = 'entry' | 'setup' | 'load' | 'peak' | 'impact' | 'recovery' | 'exit';

export const ACTION_VOCABULARY = {
  // entry
  base_entry:       { phase: 'entry' },
  paralela:         { phase: 'entry' },
  opposite_base:    { phase: 'entry' },
  // setup
  finta:            { phase: 'setup' },
  esquiva:          { phase: 'setup' },
  evasion:          { phase: 'setup' },
  cross_step:       { phase: 'setup' },
  hand_entry:       { phase: 'setup' },
  aerial_entry:     { phase: 'setup' },
  // load
  load:             { phase: 'load' },
  chamber:          { phase: 'load' },
  lift:             { phase: 'load' },
  // peak
  arc_peak:         { phase: 'peak' },
  one_hand_peak:    { phase: 'peak' },
  aerial_peak:      { phase: 'peak' },
  inversion:        { phase: 'peak' },
  // impact
  impact:           { phase: 'impact' },
  follow_through:   { phase: 'impact' },
  // recovery
  recovery:         { phase: 'recovery' },
  hand_exit:        { phase: 'recovery' },
  one_hand_exit:    { phase: 'recovery' },
  aerial_exit:      { phase: 'recovery' },
  recovery_step:    { phase: 'recovery' },
  // exit
  base_exit:        { phase: 'exit' },
} as const satisfies Record<string, { phase: ActionPhase }>;

export type MovementAction = keyof typeof ACTION_VOCABULARY;

export type PhaseMetadata = {
  entrada?: string;
  exit?: string;
  momentum?: Momentum;
  rhythm?: string;
};

export type PoseProvenance =
  | { kind: 'hand_authored' }
  | {
      kind: 'captured';
      source: {
        image_path: string;
        ingest_method: 'pose_model' | 'llm_geometry' | 'hybrid';
        captured_at: string;
      };
      author: string;
    };

export type Pose = {
  joints: Record<JointName, Vec3>;
  body: {
    ground_contacts: BodyPart[];
    airborne_parts: BodyPart[];
  };
  angles: {
    rotation_degrees: number;
    notes?: string;
  };
  phase: PhaseMetadata;
};

export type CanonicalPose = Pose & {
  id: CanonicalPoseId;
  label: string;
  role: PoseRole;
  markers: PoseMarker[];
  stance: Stance;
  provenance: PoseProvenance;
  derived_from?: CanonicalPoseId;
  suppress_panel_motion?: true;
};

export type PoseInterface = {
  entry: CanonicalPoseId;
  through: CanonicalPoseId[];
  exit: CanonicalPoseId;
};

export type Transition = {
  id: TransitionId;
  from: CanonicalPoseId;
  to: CanonicalPoseId;
  description?: string;
  momentum?: Momentum;
  rhythm_count?: number | null;
  motion?: MotionAnnotation;
};

/**
 * Describes motion happening between two checkpoints.
 *
 * Pure domain concept — no render concerns. Each kind is a typed
 * transformation over a region of the body during the transition interval.
 * This is the abstraction 3D will extend: `lateral` becomes a translation
 * vector, `spin` a rotation around the body's up-axis, `limb_arc` a rotation
 * of a limb chain around its anchor. For now, 2D front-view rendering is
 * enough, so directions are:
 *
 * - `lateral.direction` — from the figure's own perspective ('right' = the
 *   figure's own right side, i.e. viewer's left in a front view).
 * - `spin.direction` — rotation around the figure's vertical axis, as seen
 *   looking down from above ('clockwise' = figure turns to its own right).
 * - `limb_arc.direction` — rotation of the limb as rendered in the current
 *   view (front view: 'clockwise' is screen-clockwise). When 3D lands, this
 *   will carry an axis vector instead.
 */
export type MotionAnnotation =
  | { kind: 'lateral'; direction: 'left' | 'right' }
  | { kind: 'spin'; direction: 'clockwise' | 'counter_clockwise' }
  | { kind: 'limb_arc'; limb: MotionLimb; direction: 'clockwise' | 'counter_clockwise'; arc_position?: Degrees }
  | { kind: 'linear'; angle_degrees: Degrees; limb?: MotionLimb };

export type MotionLimb = 'left_leg' | 'right_leg' | 'left_arm' | 'right_arm';

export type MovementDescription = {
  intent: string;
  family?: string;
  landing_intent: 'same_side' | 'opposite_side' | 'paralela' | 'inverted_recovery' | 'cyclic';
  aliases_extended?: string[];
};

export type MovementCheckpointAnnotation = {
  ordinal: CheckpointOrdinal;
  pose: CanonicalPoseId;
  action: MovementAction;
  required: boolean;
  markers: PoseMarker[];
  movement_ref?: MovementId;
  label?: string;
  display_motion?: MotionAnnotation | 'suppress';
};

export type MovementParameters = {
  direction: 'left_to_right' | 'right_to_left' | 'neutral';
  view: 'front';
};

export type Movement = {
  id: MovementId;
  name: string;
  kind: MovementKind;
  parameters: MovementParameters;
  pose_interface: PoseInterface;
  mirror_of?: MovementId;
  inverse?: {
    id: string;
    pose_interface: PoseInterface;
  };
  rhythm_contract: RhythmId;
  lineage_dialect: LineageId;
  transitions?: Transition[];
  checkpoint_annotations?: MovementCheckpointAnnotation[];
  description?: MovementDescription;
  weight_trajectory?: WeightTrajectory;
};

/**
 * Movement-level summary of the body's motion, derived from transitions.
 * Pure read model — never hand-authored; always computed from `transitions[*].motion`.
 *
 * `net_lateral` / `net_spin`: cumulative direction (left+1/right-1 etc. then sign).
 * `phases`: contiguous runs of transitions sharing the same motion kind + direction
 *   (and limb, for `limb_arc`). Ordinals are 1-based CP numbers.
 */
export type WeightTrajectory = {
  net_lateral: 'left' | 'right' | 'neutral';
  net_spin: 'clockwise' | 'counter_clockwise' | 'none';
  phases: Array<{
    from_ordinal: number;
    to_ordinal: number;
    motion: MotionAnnotation;
  }>;
};

export type ResolvedMovement = Movement & {
  pose_atoms: CanonicalPose[];
};

// Movement composition is the higher-level authoring activity; Sequencia is the concrete domain object it produces.
export type Sequencia = {
  id: string;
  movement_refs: MovementId[];
};

export type ResolvedSequencia = {
  id: string;
  movement_refs: NonEmptyMovementRefs;
  pose_atoms: CanonicalPose[]; // collapsed, with connector dedup
  // Segment ranges are inclusive on both ends and SHARE the connector index.
  // For adjacent segments [a, b] and [b, c], pose_atoms[b] is both the exit of the
  // first segment and the entry of the second. Renderers drawing dividers BETWEEN
  // segments must place the divider at start_index, not after end_index.
  movement_segments: Array<{
    movement_id: MovementId;
    start_index: number; // index into pose_atoms
    end_index: number;
  }>;
  stance_trace: Array<{
    movement_id: MovementId;
    entry_stance: Stance;
    exit_stance: Stance;
  }>;
  entry_stance: StanceId;
  exit_stance: StanceId;
};

export type RodaState = {
  rhythm: RhythmId;
  lineage: LineageId;
};

export type Dialogue = {
  id: string;
  sequence_refs: [string, string];
  roda_state: RodaState;
};

export type Rhythm = {
  id: RhythmId;
  name: string;
  composition_rule: string;
};

export type Lineage = {
  id: LineageId;
  name: string;
  dialect_notes: string;
};

export type CapoeiraUniverse = {
  id: 'capoeira-beta-universe';
  name: string;
  pose_atoms: CanonicalPose[];
  movements: Movement[];
  sequences: Sequencia[];
  dialogues: Dialogue[];
  rhythms: Rhythm[];
  lineages: Lineage[];
};
