import { getAuPose, movementPoseOrder } from '../domain/au.js';
import { BONE_CONNECTIONS } from '../domain/types.js';
import type { BodyPart, JointName, PoseAtom, ResolvedMovement } from '../domain/types.js';
import { computeProjectionBox, projectPose } from './project.js';
import type { ProjectedPose, ProjectionBox, View } from './project.js';

export type RenderOptions = {
  width?: number;
  height?: number;
  showLabels?: boolean;
};

const DEFAULT_WIDTH = 220;
const DEFAULT_HEIGHT = 260;
const PANEL_GAP = 18;
const FIGURE_PAD_X = 24;
const FIGURE_PAD_TOP = 42;
const FIGURE_PAD_BOTTOM = 20;
const PANEL_BG = '#fffaf0';
const TORSO_STROKE = '#222222';
const ARM_STROKE = '#1f6f8b';
const LEG_STROKE = '#7a3e1d';
const HAND_FILL = '#d9f1ff';
const FOOT_FILL = '#f0b08a';
const JOINT_FILL = '#f7f2e4';
const GROUNDED_RING = '#8b3a1f';

const ARM_JOINTS = new Set<JointName>([
  'left_shoulder',
  'right_shoulder',
  'left_elbow',
  'right_elbow',
  'left_wrist',
  'right_wrist',
]);

const LEG_JOINTS = new Set<JointName>([
  'left_hip',
  'right_hip',
  'left_knee',
  'right_knee',
  'left_ankle',
  'right_ankle',
]);

const HAND_JOINTS = new Set<JointName>(['left_wrist', 'right_wrist']);
const FOOT_JOINTS = new Set<JointName>(['left_ankle', 'right_ankle']);

const CONTACT_TO_JOINT: Record<BodyPart, JointName | null> = {
  head: 'head',
  left_hand: 'left_wrist',
  right_hand: 'right_wrist',
  left_foot: 'left_ankle',
  right_foot: 'right_ankle',
  left_knee: 'left_knee',
  right_knee: 'right_knee',
  pelvis: 'pelvis',
};

export function renderPoseSvg(pose: ProjectedPose, options: RenderOptions = {}): string {
  const width = options.width ?? DEFAULT_WIDTH;
  const height = options.height ?? DEFAULT_HEIGHT;
  const renderOptions = { width, height, showLabels: options.showLabels ?? true };
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeXml(pose.label)}" data-pose-id="${pose.id}">`,
    `<rect width="100%" height="100%" rx="8" fill="${PANEL_BG}" stroke="#d9cfb8"/>`,
    renderPoseBody(pose, renderOptions),
    '</svg>',
  ].join('');
}

export function renderMovementStripSvg(movement: ResolvedMovement, view: View, options: RenderOptions = {}): string {
  const width = options.width ?? DEFAULT_WIDTH;
  const height = options.height ?? DEFAULT_HEIGHT;
  const renderOptions = { width, height, showLabels: options.showLabels ?? true };
  const box = computeProjectionBox(movement.pose_atoms);
  const poseOrder = movementPoseOrder(movement);
  const panelCount = poseOrder.length;
  const stripWidth = panelCount * width + (panelCount - 1) * PANEL_GAP;

  const panels = poseOrder.map((id, index) => {
    const pose = projectPose(getAuPose(movement, id), view, box);
    const x = index * (width + PANEL_GAP);
    return [
      `<g transform="translate(${x} 0)" data-panel-id="${pose.id}" data-view="${view}">`,
      `<rect width="${width}" height="${height}" rx="8" fill="${PANEL_BG}" stroke="#d9cfb8"/>`,
      renderPoseBody(pose, renderOptions),
      '</g>',
    ].join('');
  }).join('');

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${stripWidth}" height="${height}" viewBox="0 0 ${stripWidth} ${height}" role="img" aria-label="Au ${view} view pose strip" data-strip-view="${view}">`,
    panels,
    '</svg>',
  ].join('');
}

export function renderPoseSvgFromCanonical(
  pose: PoseAtom,
  view: View,
  box: ProjectionBox,
  options: RenderOptions = {},
): string {
  return renderPoseSvg(projectPose(pose, view, box), options);
}

function renderPoseBody(pose: ProjectedPose, options: Required<RenderOptions>): string {
  const groundedJoints = new Set(
    pose.body.ground_contacts
      .map((part) => CONTACT_TO_JOINT[part])
      .filter((jointName): jointName is JointName => jointName !== null),
  );

  const bones = BONE_CONNECTIONS.map(([from, to]) => {
    const a = toPixel(pose.joints[from], options.width, options.height);
    const b = toPixel(pose.joints[to], options.width, options.height);
    const boneStyle = getBoneStyle(from, to);
    return `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="${boneStyle.stroke}" stroke-width="${boneStyle.width}" stroke-linecap="round" data-limb="${boneStyle.limb}"/>`;
  }).join('');

  const joints = Object.entries(pose.joints).map(([jointName, point]) => {
    const pixel = toPixel(point, options.width, options.height);
    return renderJointMarker(jointName as JointName, pixel, groundedJoints.has(jointName as JointName));
  }).join('');

  const label = options.showLabels === false
    ? ''
    : `<text x="${options.width / 2}" y="24" text-anchor="middle" font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-size="15" font-weight="700" fill="#1f1f1f">${escapeXml(pose.label)}</text>`;

  return [
    label,
    `<line x1="18" y1="${options.height - 17}" x2="${options.width - 18}" y2="${options.height - 17}" stroke="#c7bda7" stroke-width="2" stroke-dasharray="5 7"/>`,
    `<g class="bones">${bones}</g>`,
    `<g class="joints">${joints}</g>`,
  ].join('');
}

function getBoneStyle(from: JointName, to: JointName): { stroke: string; width: number; limb: string } {
  if (ARM_JOINTS.has(from) && ARM_JOINTS.has(to)) {
    return { stroke: ARM_STROKE, width: 4.5, limb: 'arm' };
  }
  if (LEG_JOINTS.has(from) && LEG_JOINTS.has(to)) {
    return { stroke: LEG_STROKE, width: 6, limb: 'leg' };
  }
  return { stroke: TORSO_STROKE, width: 5, limb: 'torso' };
}

function renderJointMarker(jointName: JointName, point: { x: number; y: number }, grounded: boolean): string {
  const stroke = grounded ? GROUNDED_RING : TORSO_STROKE;
  const strokeWidth = grounded ? 3 : 2;
  if (HAND_JOINTS.has(jointName)) {
    const size = grounded ? 12 : 10;
    return `<rect x="${round(point.x - size / 2)}" y="${round(point.y - size / 2)}" width="${size}" height="${size}" rx="2" fill="${HAND_FILL}" stroke="${stroke}" stroke-width="${strokeWidth}" data-joint="${jointName}" data-part="hand"/>`;
  }
  if (FOOT_JOINTS.has(jointName)) {
    return `<circle cx="${point.x}" cy="${point.y}" r="${grounded ? 8 : 6}" fill="${FOOT_FILL}" stroke="${stroke}" stroke-width="${strokeWidth}" data-joint="${jointName}" data-part="foot"/>`;
  }
  return `<circle cx="${point.x}" cy="${point.y}" r="${grounded ? 7 : 5}" fill="${JOINT_FILL}" stroke="${stroke}" stroke-width="${strokeWidth}" data-joint="${jointName}"/>`;
}

function toPixel(point: { x: number; y: number }, width: number, height: number): { x: number; y: number } {
  const usableWidth = width - FIGURE_PAD_X * 2;
  const usableHeight = height - FIGURE_PAD_TOP - FIGURE_PAD_BOTTOM;
  return {
    x: round(FIGURE_PAD_X + point.x * usableWidth),
    y: round(FIGURE_PAD_TOP + point.y * usableHeight),
  };
}

function round(value: number): number {
  return Math.round(value * 1000) / 1000;
}

function escapeXml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}
