import type { AuthoredPoseAtom, PoseDescription } from '../authoring/types.js';
import type {
  ActionPhase,
  BodyPart,
  CanonicalPoseId,
  JointName,
  MovementAction,
  MovementId,
  PoseMarker,
  PoseRole,
  Stance,
  Vec3,
} from '../domain/types.js';

export type ImageSource = {
  image_path: string;
  media_type?: string;
};

export type IngestMethod = 'pose_model' | 'llm_geometry' | 'hybrid';

export type LandmarkSample = {
  landmarks: readonly Vec3[];
  confidence: readonly number[];
};

export type SemanticFields = {
  role: PoseRole;
  stance: Stance;
  action: MovementAction;
  phase: ActionPhase;
  label: string;
  markers: PoseMarker[];
  ground_contacts: BodyPart[];
  description: PoseDescription;
};

export type IllustrationGeometryFields = {
  joints: Record<JointName, Vec3>;
  ingest_method: 'llm_geometry';
};

export interface LandmarkVisionLLM {
  detectLandmarks(image: ImageSource): Promise<LandmarkSample>;
}

export type IngestProposal = {
  movement_id: MovementId;
  pose_id: CanonicalPoseId;
  source: ImageSource;
  ingest_method: IngestMethod;
  pose: AuthoredPoseAtom;
  preview_pose?: AuthoredPoseAtom;
  confidence?: Partial<Record<JointName, number>>;
  notes?: readonly string[];
};
