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

export type CanonicalPoseId = 'CP1' | 'CP2' | 'CP3' | 'CP4' | 'CP1_STEP_EXIT';

export type BodyPart =
  | 'head'
  | 'left_hand'
  | 'right_hand'
  | 'left_foot'
  | 'right_foot'
  | 'left_knee'
  | 'right_knee'
  | 'pelvis';

export type PoseRole = 'start_exit' | 'entry_tilt' | 'inversion' | 'exit_tilt' | 'step_exit';

export type Momentum = 'creating' | 'maintaining' | 'recovering';

export type PhaseMetadata = {
  entrada?: string;
  exit?: string;
  momentum?: Momentum;
  rhythm?: string;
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
};

export type Transition = {
  id: string;
  from: CanonicalPoseId;
  to: CanonicalPoseId;
  description?: string;
  momentum?: Momentum;
  rhythm_count?: number | null;
};

export type Movement = {
  id: 'au';
  name: 'Au';
  canonical_poses: CanonicalPose[];
  transitions: Transition[];
};

export type Sequence = {
  id: string;
  movements: Movement[];
};
