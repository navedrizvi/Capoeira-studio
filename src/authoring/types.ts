import type {
  CanonicalPose,
  CanonicalPoseId,
  CapoeiraUniverse,
  GingaSide,
  LineageId,
  Momentum,
  Movement,
  MovementAction,
  MovementId,
  MovementKind,
  MovementParameters,
  MovementPatternStep,
  PoseMarker,
  RhythmId,
  Sequencia,
  StartEndParity,
  Transition,
} from '../domain/types.js';

export type ValidationException = {
  rule: 'ground_contact_tolerance' | 'ginga_base_width';
  reason: string;
};

export type PoseDescription = {
  body_shape: string;
  weight: 'left_foot' | 'right_foot' | 'both_feet' | 'hands' | 'transient';
  facing: 'forward' | 'left' | 'right' | 'inverted';
  landmarks?: string[];
};

export type MovementDescription = {
  intent: string;
  family?: string;
  landing_intent: 'same_side' | 'opposite_side' | 'inverted_recovery' | 'cyclic';
  aliases_extended?: string[];
};

export type AuthoredPoseAtom =
  & Pick<CanonicalPose, 'id' | 'label' | 'role' | 'stance' | 'phase'>
  & Partial<Pick<CanonicalPose, 'derived_from' | 'joints' | 'body' | 'angles' | 'markers'>>
  & { validation_exceptions?: ValidationException[]; description?: PoseDescription };

export type PoseAtomsFile = {
  pose_atoms: AuthoredPoseAtom[];
};

export type PatternStepInput =
  & Partial<Pick<MovementPatternStep, 'id' | 'label' | 'ginga_side' | 'front_limbs' | 'back_limbs' | 'movement_ref' | 'canonical_pose_ref' | 'notes'>>
  & {
    include?: boolean;
  };

export type CheckpointTransitionInput =
  & Partial<Pick<Transition, 'id' | 'description' | 'momentum' | 'rhythm_count'>>
  & {
    momentum?: Momentum;
  };

export type MovementCheckpoint = {
  pose: CanonicalPoseId;
  action: MovementAction;
  required?: boolean;
  optional_reason?: string;
  movement_ref?: MovementId;
  canonical_pose_ref?: CanonicalPoseId;
  pattern?: boolean | PatternStepInput;
  transition?: CheckpointTransitionInput;
  markers?: PoseMarker[];
  label?: string;
  notes?: string;
  teaching_exception?: string;
};

export type MovementRecipe = {
  type: 'movement';
  id: MovementId;
  name: string;
  kind: MovementKind;
  parameters: MovementParameters;
  rhythm_contract: RhythmId;
  lineage_dialect: LineageId;
  aliases?: string[];
  start_end_parity: StartEndParity;
  sequence: MovementCheckpoint[];
  pattern_steps?: PatternStepInput[];
  pattern_notes?: string;
  teaching_exception?: string;
  description?: MovementDescription;
};

export type MirrorMovementRecipe = {
  type: 'mirror';
  id: MovementId;
  name: string;
  mirror_of: MovementId;
};

export type MovementDefinition = MovementRecipe | MirrorMovementRecipe;

export type UniverseMetadata = {
  id: CapoeiraUniverse['id'];
  name: string;
  sequences: Sequencia[];
  dialogues: CapoeiraUniverse['dialogues'];
  rhythms: CapoeiraUniverse['rhythms'];
  lineages: CapoeiraUniverse['lineages'];
};

export type CompiledUniverseJson = Omit<CapoeiraUniverse, 'pose_atoms' | 'movements'> & {
  pose_atoms: AuthoredPoseAtom[];
  movements: Movement[];
};

export type PoseCatalog = {
  rawPoseAtoms: AuthoredPoseAtom[];
  resolvedPoseAtoms: CanonicalPose[];
  rawPoseById: ReadonlyMap<CanonicalPoseId, AuthoredPoseAtom>;
  resolvedPoseById: ReadonlyMap<CanonicalPoseId, CanonicalPose>;
};

export type PatternStepDefaults = {
  id: string;
  label: string;
  ginga_side?: GingaSide;
  movement_ref?: MovementId;
  canonical_pose_ref?: CanonicalPoseId;
};
