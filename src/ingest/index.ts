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
} from './gemini.js';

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
