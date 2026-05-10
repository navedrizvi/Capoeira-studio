export type {
  ImageSource,
  IllustrationGeometryFields,
  IngestMethod,
  IngestProposal,
  LandmarkSample,
  LandmarkVisionLLM,
  SemanticFields,
} from './types.js';

export {
  GEOMETRY_PROMPT_ID,
  loadGeometryPrompt,
  parseIllustrationGeometry,
} from './llm-geometry.js';

export {
  SEMANTIC_PROMPT_ID,
  loadSemanticPrompt,
  parseSemanticFields,
} from './llm-semantic.js';

export {
  ClaudeVisionLLM,
} from './claude.js';

export {
  GeminiVisionLLM,
  GEMINI_MODEL_LADDER,
} from './gemini.js';

export {
  applyCritiquePatch,
  buildSourceProportionReport,
  measureProportions,
  parseHighQualityCorrection,
  parsePreviewCritique,
} from './high-quality.js';

export type {
  HighQualityCorrection,
  HighQualityReviewVisionLLM,
  PreviewCritique,
  QualityMode,
  SourceProportionReport,
} from './high-quality.js';

export {
  HIGH_QUALITY_CORRECTION_JSON_SCHEMA,
  ILLUSTRATION_GEOMETRY_JSON_SCHEMA,
  LANDMARKS_33_JSON_SCHEMA,
  PREVIEW_CRITIQUE_JSON_SCHEMA,
  SEMANTIC_FIELDS_JSON_SCHEMA,
} from './schemas.js';

export {
  buildIngestProposal,
  DEFAULT_INGEST_AUTHOR,
  writeProposalArtifacts,
} from './proposal.js';

export {
  canonicalizeLandmarks,
} from './canonicalize.js';

export {
  remapLandmarks33ToJoints,
} from './landmark-remap.js';

export {
  meanConfidence,
  parseLandmarkSample,
  runPoseModel,
} from './pose-model.js';

export {
  IngestValidationError,
} from './validation.js';
