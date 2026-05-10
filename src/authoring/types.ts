import type {
  BodyPart,
  CanonicalPose,
  CanonicalPoseId,
  CapoeiraUniverse,
  JointName,
  LineageId,
  Momentum,
  Movement,
  MovementAction,
  MovementDescription,
  MovementId,
  MovementKind,
  MovementParameters,
  PoseMarker,
  RhythmId,
  Sequencia,
  StartEndParity,
  Transition,
  Vec3,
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

/**
 * Corporeal description on an authored pose atom.
 *
 * Always authored explicitly — every atom must declare either a
 * {@link PoseDescription} block or the literal `null` value. A missing
 * field is treated as an authoring error by the grammar validator.
 *
 * `null` is the "deliberate abstraction" marker: the pose is a schematic
 * label (e.g. `PARALELA`, `STEP_FIENTA`) that derives its geometry from a
 * parent and carries no distinct corporeal reading of its own.
 */
export type PoseDescriptionField = PoseDescription | null;

export type PoseModifier =
  | { op: 'translate_joint'; joint: JointName; delta: Partial<Vec3> }
  | { op: 'rotate_limb'; root: JointName; tip: JointName; degrees: number; axis: 'x' | 'y' | 'z' }
  | { op: 'set_ground_contact'; parts: BodyPart[] }
  | { op: 'mirror_lr' };

export type AuthoredPoseAtom =
  & Pick<CanonicalPose, 'id' | 'label' | 'role' | 'stance' | 'phase'>
  & Partial<Pick<CanonicalPose, 'derived_from' | 'joints' | 'body' | 'angles' | 'markers' | 'provenance' | 'suppress_panel_motion'>>
  & { modifiers?: PoseModifier[]; validation_exceptions?: ValidationException[]; description?: PoseDescriptionField };

export type PoseAtomsFile = {
  pose_atoms: AuthoredPoseAtom[];
};

export type CheckpointTransitionInput =
  & Partial<Pick<Transition, 'id' | 'description' | 'rhythm_count' | 'motion'>>
  & { momentum?: Momentum };

export type MovementCheckpoint = {
  pose: CanonicalPoseId;
  action: MovementAction;
  required?: boolean;
  optional_reason?: string;
  movement_ref?: MovementId;
  /**
   * Describes the transition ARRIVING at this checkpoint (from the previous one).
   *
   * RENDERING RULE: The arrow renders on the PREVIOUS panel (the source panel),
   * not on this checkpoint's panel. So to show an arrow on CP3's rendered panel,
   * put `transition` on CP4 (the next checkpoint in the sequence).
   *
   * Why: the compiler stores `sequence[N].transition` as `transitions[N-1]`,
   * and the renderer draws `transitions[index]` on `panel[index]`.
   */
  transition?: CheckpointTransitionInput;
  /**
   * Overrides the motion glyph shown on this checkpoint's rendered panel.
   * Use `null` to hide the panel arrow while preserving semantic transition motion.
   */
  display_motion?: CheckpointTransitionInput['motion'] | 'suppress';
  final_motion?: CheckpointTransitionInput['motion'];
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
  teaching_exception?: string;
  description?: MovementDescription;
};

export type MirrorMovementRecipe = {
  type: 'mirror';
  id: MovementId;
  name: string;
  mirror_of: MovementId;
};

export type VariantMovementRecipe = {
  type: 'variant';
  id: MovementId;
  name: string;
  variant_of: MovementId;
  replace: Array<{ ordinal: number; checkpoint: MovementCheckpoint }>;
  aliases?: string[];
  description?: MovementDescription;
};

export type MovementDefinition = MovementRecipe | MirrorMovementRecipe | VariantMovementRecipe;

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
