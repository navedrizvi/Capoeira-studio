import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { AuthoredPoseAtom } from '../authoring/types.js';
import {
  BONE_CONNECTIONS,
  CANONICAL_SKELETON,
  type BodyPart,
  type CanonicalPose,
  type JointName,
  type MovementId,
  type MovementAction,
  type PoseProvenance,
  type Vec3,
} from '../domain/types.js';
import { computeProjectionBox } from '../render/project.js';
import { renderPoseSvgFromCanonical } from '../render/svgRenderer.js';
import type { ImageSource, IngestMethod, IngestProposal, SemanticFields } from './types.js';

export const DEFAULT_INGEST_AUTHOR = 'vpi-cli';
const BONE_RATIO_ADVISORY_THRESHOLD = 0.3;
const MAX_BONE_RATIO_ADVISORY_ITEMS = 4;

const RENDERED_AIRBORNE_PARTS: readonly BodyPart[] = [
  'left_hand',
  'right_hand',
  'left_foot',
  'right_foot',
];

export type BuildProposalInput = {
  movement_id: MovementId;
  pose_id: string;
  source: ImageSource;
  ingest_method: IngestMethod;
  semantic: SemanticFields;
  joints: Record<JointName, Vec3>;
  rotation_degrees?: number;
  angle_notes?: string;
  derived_from?: string;
};

export type ProposalArtifact = AuthoredPoseAtom & {
  provenance: {
    kind: 'captured';
    source: {
      image_path: string;
      ingest_method: IngestMethod;
      captured_at: string;
    };
    author: string;
  };
  vpi_review: {
    movement_id: MovementId;
    action: MovementAction;
    phase: SemanticFields['phase'];
    notes: string[];
  };
};

export type WriteProposalOptions = {
  rootDir?: string;
  artifactStem?: string;
  capturedAt?: Date;
  author?: string;
  notes?: string[];
};

export function buildIngestProposal(input: BuildProposalInput): IngestProposal & { action: MovementAction; phase: SemanticFields['phase'] } {
  const resolvedPose: AuthoredPoseAtom = {
    id: input.pose_id,
    label: input.semantic.label,
    role: input.semantic.role,
    stance: input.semantic.stance,
    markers: input.semantic.markers,
    description: input.semantic.description,
    joints: input.joints,
    body: {
      ground_contacts: input.semantic.ground_contacts,
      airborne_parts: deriveAirborneParts(input.semantic.ground_contacts),
    },
    angles: {
      rotation_degrees: input.rotation_degrees ?? inferRotationDegrees(input.semantic.description.facing),
      notes: input.angle_notes ?? `VPI ${input.ingest_method} proposal; reviewer should verify angle and support contacts before accepting.`,
    },
    phase: {
      momentum: inferMomentum(input.semantic.phase),
      rhythm: `VPI ${input.ingest_method} proposal for ${input.semantic.action} (${input.semantic.phase}).`,
    },
  };
  const pose: AuthoredPoseAtom = input.derived_from
    ? {
        id: input.pose_id,
        label: input.semantic.label,
        role: input.semantic.role,
        stance: input.semantic.stance,
        markers: input.semantic.markers,
        description: input.semantic.description,
        phase: resolvedPose.phase,
        derived_from: input.derived_from,
      }
    : resolvedPose;

  return {
    movement_id: input.movement_id,
    pose_id: input.pose_id,
    source: input.source,
    ingest_method: input.ingest_method,
    pose,
    preview_pose: resolvedPose,
    action: input.semantic.action,
    phase: input.semantic.phase,
  };
}

export async function writeProposalArtifacts(
  proposal: IngestProposal & { action: MovementAction; phase: SemanticFields['phase'] },
  options: WriteProposalOptions = {},
): Promise<{ jsonPath: string; commitJsonPath: string; previewPath: string }> {
  const rootDir = options.rootDir ?? process.cwd();
  const outDir = path.join(rootDir, 'review/artifacts/proposed-atoms', proposal.movement_id);
  await mkdir(outDir, { recursive: true });

  const artifactStem = options.artifactStem ?? proposal.pose_id;
  const jsonPath = path.join(outDir, `${artifactStem}.json`);
  const commitJsonPath = path.join(outDir, `${artifactStem}.commit.json`);
  const previewPath = path.join(outDir, `${artifactStem}.preview.svg`);
  const capturedAt = (options.capturedAt ?? new Date()).toISOString();
  const provenance: Extract<PoseProvenance, { kind: 'captured' }> = {
    kind: 'captured',
    source: {
      image_path: proposal.source.image_path,
      ingest_method: proposal.ingest_method,
      captured_at: capturedAt,
    },
    author: options.author ?? DEFAULT_INGEST_AUTHOR,
  };
  const commitArtifact: AuthoredPoseAtom & { provenance: Extract<PoseProvenance, { kind: 'captured' }> } = {
    ...proposal.pose,
    provenance,
  };
  const previewPose = proposal.preview_pose ?? proposal.pose;
  const reviewNotes = reviewNotesForProposal(proposal, previewPose, options.notes);
  const artifact: ProposalArtifact = {
    ...commitArtifact,
    vpi_review: {
      movement_id: proposal.movement_id,
      action: proposal.action,
      phase: proposal.phase,
      notes: reviewNotes,
    },
  };

  await writeFile(commitJsonPath, `${JSON.stringify(commitArtifact, null, 2)}\n`, 'utf8');
  await writeFile(jsonPath, `${JSON.stringify(artifact, null, 2)}\n`, 'utf8');

  const canonical = asCanonicalPose(previewPose);
  const box = computeProjectionBox([canonical]);
  await writeFile(previewPath, renderPoseSvgFromCanonical(canonical, box, {
    showLabels: true,
    labelOverride: canonical.label,
  }), 'utf8');

  return { jsonPath, commitJsonPath, previewPath };
}

function reviewNotesForProposal(
  proposal: IngestProposal & { action: MovementAction; phase: SemanticFields['phase'] },
  previewPose: AuthoredPoseAtom,
  optionNotes: readonly string[] | undefined,
): string[] {
  const notes = [
    ...(proposal.notes ?? []),
    ...(optionNotes ?? []),
    ...boneRatioAdvisoryNotes(previewPose, proposal.ingest_method),
    ...(proposal.pose.derived_from
      ? [
          `Derived-from proposal: ${proposal.pose_id} commits derived_from=${proposal.pose.derived_from}; compare the preview SVG before accepting modifiers or replacing source geometry.`,
        ]
      : []),
    'Human reviewer must compare preview with source reference before copying the atom into content/movements/poses/.',
    'When accepting a captured atom, preserve the provenance block from the commit JSON; otherwise schema defaulting will silently mark it hand_authored.',
  ];
  return [...new Set(notes)];
}

function boneRatioAdvisoryNotes(pose: AuthoredPoseAtom, ingestMethod: IngestMethod): string[] {
  if (ingestMethod === 'pose_model' || !pose.joints) return [];

  const torso = distance(pose.joints.neck, pose.joints.pelvis);
  if (!Number.isFinite(torso) || torso <= 0) {
    return [`Bone-ratio advisory: ${ingestMethod} geometry could not be compared to CANONICAL_SKELETON because neck:pelvis length is zero.`];
  }

  const deviations = BONE_CONNECTIONS.flatMap(([from, to]) => {
    const expected = canonicalSkeletonRatio(from, to);
    if (expected === undefined || expected <= 0) return [];
    const measured = distance(pose.joints![from], pose.joints![to]) / torso;
    const relativeDelta = (measured - expected) / expected;
    if (Math.abs(relativeDelta) <= BONE_RATIO_ADVISORY_THRESHOLD) return [];
    return [{ from, to, measured, expected, relativeDelta }];
  }).sort((a, b) => Math.abs(b.relativeDelta) - Math.abs(a.relativeDelta));

  if (deviations.length === 0) return [];

  const summary = deviations
    .slice(0, MAX_BONE_RATIO_ADVISORY_ITEMS)
    .map(({ from, to, relativeDelta }) => `${from}->${to} ${formatSignedPercent(relativeDelta)}`)
    .join(', ');
  const omitted = deviations.length > MAX_BONE_RATIO_ADVISORY_ITEMS
    ? `, plus ${deviations.length - MAX_BONE_RATIO_ADVISORY_ITEMS} more`
    : '';
  return [
    `Bone-ratio advisory: ${ingestMethod} geometry deviates >30% from CANONICAL_SKELETON on ${summary}${omitted}; reviewer should verify stylized proportions before accepting.`,
  ];
}

function canonicalSkeletonRatio(from: JointName, to: JointName): number | undefined {
  const key = `${from}:${to}` as keyof typeof CANONICAL_SKELETON;
  const reverseKey = `${to}:${from}` as keyof typeof CANONICAL_SKELETON;
  return CANONICAL_SKELETON[key] ?? CANONICAL_SKELETON[reverseKey];
}

function distance(a: Vec3, b: Vec3): number {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

function formatSignedPercent(value: number): string {
  const percent = Math.round(value * 100);
  return `${percent >= 0 ? '+' : ''}${percent}%`;
}

function deriveAirborneParts(groundContacts: readonly BodyPart[]): BodyPart[] {
  const grounded = new Set(groundContacts);
  return RENDERED_AIRBORNE_PARTS.filter((part) => !grounded.has(part));
}

function inferRotationDegrees(facing: SemanticFields['description']['facing']): number {
  if (facing === 'right') return 55;
  if (facing === 'inverted') return 90;
  if (facing === 'left') return 125;
  return 0;
}

function inferMomentum(phase: SemanticFields['phase']): 'creating' | 'maintaining' | 'recovering' {
  if (phase === 'entry' || phase === 'setup' || phase === 'load') return 'creating';
  if (phase === 'recovery' || phase === 'exit') return 'recovering';
  return 'maintaining';
}

function asCanonicalPose(pose: AuthoredPoseAtom): CanonicalPose {
  if (!pose.joints || !pose.body || !pose.angles) {
    throw new Error(`Proposal ${pose.id} must carry resolved joints, body, and angles to render a preview`);
  }
  return {
    id: pose.id,
    label: pose.label,
    role: pose.role,
    markers: pose.markers ?? [],
    stance: pose.stance,
    provenance: pose.provenance ?? { kind: 'hand_authored' },
    joints: pose.joints,
    body: pose.body,
    angles: pose.angles,
    phase: pose.phase,
  };
}
