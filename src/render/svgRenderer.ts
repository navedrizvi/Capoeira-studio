import { BONE_CONNECTIONS } from '../domain/types.js';
import type { BodyPart, CanonicalPose, JointName, MotionAnnotation, MovementCheckpointAnnotation, PoseMarker, Transition } from '../domain/types.js';
import { roundToSvgPrecision } from '../domain/numeric.js';
import { optionalPropertyFromUndefined } from '../fp/optional.js';
import { computeProjectionBox, projectPose } from './project.js';
import type { ProjectedPose, ProjectionBox } from './project.js';

export type View = 'front';
export type CpOrder = 'source' | 'reverse';

export type RenderOptions = {
  width?: number;
  height?: number;
  showLabels?: boolean;
  showArrows?: boolean;
  labelOverride?: string;
  cpOrder?: CpOrder;
};

const DEFAULT_WIDTH = 220;
const DEFAULT_HEIGHT = 260;
const PANEL_GAP = 18;
const FIGURE_PAD_X = 24;
const FIGURE_PAD_TOP = 80;
const FIGURE_PAD_BOTTOM = 20;
const PANEL_BG = '#fffaf0';
const TORSO_STROKE = '#222222';
const ARM_STROKE = '#1f6f8b';
const LEG_STROKE = '#7a3e1d';
const HAND_FILL = '#d9f1ff';
const FOOT_FILL = '#f0b08a';
const JOINT_FILL = '#f7f2e4';
const GROUNDED_RING = '#8b3a1f';
const MOTION_STROKE = '#8e44ad';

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

const CONTACT_TO_JOINT: Record<BodyPart, JointName> = {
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
  const renderOptions = {
    width,
    height,
    showLabels: options.showLabels ?? true,
    ...optionalPropertyFromUndefined('labelOverride', options.labelOverride),
  };
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeXml(options.labelOverride ?? pose.label)}" data-pose-id="${escapeXml(pose.id)}">`,
    `<rect width="100%" height="100%" rx="8" fill="${PANEL_BG}" stroke="#d9cfb8"/>`,
    renderPoseBody(pose, renderOptions),
    '</svg>',
  ].join('');
}

export function renderMovementStripSvg(
  movement: {
    id: string;
    name?: string;
    pose_atoms: CanonicalPose[];
    transitions?: Transition[];
    checkpoint_annotations?: Partial<Pick<MovementCheckpointAnnotation, 'action' | 'display_motion'>>[];
  },
  view: View,
  boxOverride?: ProjectionBox,
  options: RenderOptions = {},
): string {
  const width = options.width ?? DEFAULT_WIDTH;
  const height = options.height ?? DEFAULT_HEIGHT;
  const name = movement.name ?? movement.id;
  const showArrows = options.showArrows ?? true;
  const renderOptions = { width, height, showLabels: options.showLabels ?? true };
  const box = boxOverride ?? computeProjectionBox(movement.pose_atoms);
  const panelEntries = orderedPanelEntries(movement.pose_atoms, options.cpOrder ?? 'source');
  const panelCount = panelEntries.length;
  const stripWidth = panelCount * width + (panelCount - 1) * PANEL_GAP;

  const panels = panelEntries.map(({ pose: canonicalPose, sourceIndex }, renderIndex) => {
    const pose = projectPose(canonicalPose, box);
    const x = renderIndex * (width + PANEL_GAP);
    const labelOverride = `CP ${sourceIndex + 1} - ${options.labelOverride ?? pose.label}`;
    const panelOptions = { ...renderOptions, labelOverride };
    // The motion of the transition LEAVING this panel (transitions[sourceIndex] goes from CP[sourceIndex] to CP[sourceIndex+1]).
    // Fall back to checkpoint_annotations[index].display_motion for the final panel.
    const checkpoint = movement.checkpoint_annotations?.[sourceIndex];
    const panelDisplayMotion = checkpoint?.display_motion;
    const outgoingMotion = panelDisplayMotion === 'suppress'
      ? undefined
      : panelDisplayMotion ?? movement.transitions?.[sourceIndex]?.motion;
    const isImpactCue = checkpoint?.action === 'impact' && panelDisplayMotion !== undefined;
    const motionOverlay = showArrows && outgoingMotion
      ? renderMotionAnnotation(outgoingMotion, width, height, isImpactCue)
      : '';

    return [
      `<g transform="translate(${x} 0)" data-panel-id="${escapeXml(pose.id)}" data-view="${escapeXml(view)}">`,
      `<rect width="${width}" height="${height}" rx="8" fill="${PANEL_BG}" stroke="#d9cfb8"/>`,
      renderPoseBody(pose, panelOptions),
      motionOverlay,
      '</g>',
    ].join('');
  }).join('');

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${stripWidth}" height="${height}" viewBox="0 0 ${stripWidth} ${height}" role="img" aria-label="${escapeXml(name)} ${escapeXml(view)} view pose strip" data-strip-view="${escapeXml(view)}">`,
    panels,
    '</svg>',
  ].join('');
}

function orderedPanelEntries(
  poses: readonly CanonicalPose[],
  cpOrder: CpOrder,
): Array<{ pose: CanonicalPose; sourceIndex: number }> {
  const entries = poses.map((pose, sourceIndex) => ({ pose, sourceIndex }));
  return cpOrder === 'reverse' ? entries.reverse() : entries;
}

export function renderPoseSvgFromCanonical(
  pose: CanonicalPose,
  box: ProjectionBox,
  options: RenderOptions = {},
): string {
  return renderPoseSvg(projectPose(pose, box), options);
}

function renderPoseBody(
  pose: ProjectedPose,
  options: { width: number; height: number; showLabels: boolean; labelOverride?: string },
): string {
  const groundedJoints = new Set(
    pose.body.ground_contacts.map((part) => CONTACT_TO_JOINT[part]),
  );

  const bones = BONE_CONNECTIONS.map(([from, to]) => {
    const a = toPixel(pose.joints[from], options.width, options.height);
    const b = toPixel(pose.joints[to], options.width, options.height);
    const boneStyle = getBoneStyle(from, to);
    return `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="${boneStyle.stroke}" stroke-width="${boneStyle.width}" stroke-linecap="round" data-limb="${escapeXml(boneStyle.limb)}"/>`;
  }).join('');

  const joints = Object.entries(pose.joints).map(([jointName, point]) => {
    const pixel = toPixel(point, options.width, options.height);
    return renderJointMarker(jointName as JointName, pixel, groundedJoints.has(jointName as JointName));
  }).join('');

  const labelResult = options.showLabels === false
    ? { svg: '', lineCount: 0 }
    : renderWrappedText(options.labelOverride ?? pose.label, options.width / 2, 24, 15, '700', '#1f1f1f', 25);

  const markerY = options.showLabels === false ? 24 : 24 + labelResult.lineCount * 18;
  const markersSvg = renderPoseMarkers(pose.markers, options.width, markerY);

  return [
    labelResult.svg,
    markersSvg,
    `<line x1="18" y1="${options.height - 17}" x2="${options.width - 18}" y2="${options.height - 17}" stroke="#c7bda7" stroke-width="2" stroke-dasharray="5 7"/>`,
    `<g class="bones">${bones}</g>`,
    `<g class="joints">${joints}</g>`,
  ].join('');
}

function renderWrappedText(
  text: string,
  x: number,
  y: number,
  fontSize: number,
  fontWeight: string,
  color: string,
  maxChars: number,
): { svg: string; lineCount: number } {
  const lines = wrapText(text, maxChars);
  if (lines.length === 0) return { svg: '', lineCount: 0 };

  const lineHeight = fontSize * 1.2;
  const svg = `<text x="${x}" y="${y}" text-anchor="middle" font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-size="${fontSize}" font-weight="${fontWeight}" fill="${color}">` +
    lines.map((line, i) => `<tspan x="${x}" dy="${i === 0 ? 0 : lineHeight}">${escapeXml(line)}</tspan>`).join('') +
    '</text>';
  return { svg, lineCount: lines.length };
}

function wrapText(text: string, maxChars: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let currentLine = '';

  for (const word of words) {
    if (currentLine.length + word.length > maxChars && currentLine.length > 0) {
      lines.push(currentLine.trim());
      currentLine = word + ' ';
    } else {
      currentLine += word + ' ';
    }
  }
  if (currentLine.trim().length > 0) {
    lines.push(currentLine.trim());
  }
  return lines;
}

function renderPoseMarkers(markers: PoseMarker[], width: number, y: number): string {
  if (markers.length === 0) return '';

  const label = markers.map((marker) => `(${marker.label ?? marker.kind})`).join(' ');
  const markerNames = markers.map((marker) => marker.kind).join(' ');

  return `<g class="pose-markers" data-pose-marker="${escapeXml(markerNames)}"><text x="${width / 2}" y="${y}" text-anchor="middle" font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-size="12" font-weight="500" fill="#4a4a4a">${escapeXml(label)}</text></g>`;
}

/**
 * Render a motion annotation as a small SVG glyph overlaid on a panel.
 * - lateral: horizontal arrow, offset to the direction side, at mid-figure height.
 * - spin: small circular arc with arrowhead, near the head.
 * - limb_arc: larger arc with arrowhead; legs below pelvis, arms above shoulders.
 */
function renderMotionAnnotation(motion: MotionAnnotation, width: number, height: number, isImpactCue: boolean): string {
  const markerDef = `<defs><marker id="motion-arrow" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0 L8 4 L0 8 z" fill="${MOTION_STROKE}"/></marker></defs>`;
  if (motion.kind === 'lateral') {
    const midY = height / 2 + 10;
    const arrowLen = 60;
    const cx = width / 2;
    const x1 = motion.direction === 'right' ? cx - arrowLen / 2 : cx + arrowLen / 2;
    const x2 = motion.direction === 'right' ? cx + arrowLen / 2 : cx - arrowLen / 2;
    return [
      `<g class="motion-annotation" data-motion-kind="lateral" data-motion-direction="${motion.direction}">`,
      markerDef,
      `<line x1="${x1}" y1="${midY}" x2="${x2}" y2="${midY}" stroke="${MOTION_STROKE}" stroke-width="3" stroke-linecap="round" marker-end="url(#motion-arrow)"/>`,
      '</g>',
    ].join('');
  }
  if (motion.kind === 'spin') {
    // Circular arc near the head. Clockwise arrowhead at the right; CCW arrowhead at the left.
    const cx = width / 2;
    const cy = 95;
    const r = 14;
    // Full 3/4 arc sweeping, with arrowhead placed to indicate direction.
    // CW: start at (cx, cy - r), sweep clockwise to (cx + r, cy).
    // CCW: start at (cx, cy - r), sweep counter-clockwise to (cx - r, cy).
    const cw = motion.direction === 'clockwise';
    const startX = cx;
    const startY = cy - r;
    const endX = cw ? cx + r : cx - r;
    const endY = cy;
    const sweepFlag = cw ? 1 : 0;
    const path = `M${startX} ${startY} A${r} ${r} 0 0 ${sweepFlag} ${endX} ${endY}`;
    return [
      `<g class="motion-annotation" data-motion-kind="spin" data-motion-direction="${motion.direction}">`,
      markerDef,
      `<path d="${path}" stroke="${MOTION_STROKE}" stroke-width="3" fill="none" stroke-linecap="round" marker-end="url(#motion-arrow)"/>`,
      '</g>',
    ].join('');
  }
  if (motion.kind === 'linear') {
    // Straight arrow at a given angle. 0°=right, 90°=up (math convention).
    // The straight arrow uses the standard position in the front-view strip.
    const len = 50;
    const isLeg = motion.limb === 'left_leg' || motion.limb === 'right_leg';
    const rad = -(motion.angle_degrees * Math.PI) / 180; // negate for SVG y-down
    const cx = width * 0.25;
    const cy = isLeg ? height / 2 + 10 : height / 2 - 30;
    const x1 = round(cx - (len / 2) * Math.cos(rad));
    const y1 = round(cy - (len / 2) * Math.sin(rad));
    const x2 = round(cx + (len / 2) * Math.cos(rad));
    const y2 = round(cy + (len / 2) * Math.sin(rad));
    return [
      `<g class="motion-annotation" data-motion-kind="linear" data-motion-angle="${motion.angle_degrees}">`,
      markerDef,
      `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${MOTION_STROKE}" stroke-width="3" stroke-linecap="round" marker-end="url(#motion-arrow)"/>`,
      '</g>',
    ].join('');
  }
  // limb_arc
  const isLeg = motion.limb === 'left_leg' || motion.limb === 'right_leg';
  const cw = motion.direction === 'clockwise';
  const sideCue = isImpactCue && isLeg;
  const cx = sideCue ? width * (cw ? 0.25 : 0.75) : width / 2;
  const cy = sideCue ? height / 2 + 10 : isLeg ? height - 55 : 80;
  const r = sideCue ? 24 : 50;

  let path: string;
  if (motion.arc_position !== undefined) {
    // arc_position: degrees, 0=3 o'clock, increasing counter-clockwise.
    // Arrowhead sits at arc_position; semi-circle (180°) trails behind it in the
    // direction opposite to movement (i.e. the arc start is 180° clockwise from tip).
    // SVG coords: x right, y down → angle in SVG = -arc_position_rad (flip y).
    const tipRad = -(motion.arc_position * Math.PI) / 180;
    const tipX = round(cx + r * Math.cos(tipRad));
    const tipY = round(cy + r * Math.sin(tipRad));
    // Start of arc is 180° away (opposite side of circle)
    const startRad = tipRad + Math.PI;
    const startX = round(cx + r * Math.cos(startRad));
    const startY = round(cy + r * Math.sin(startRad));
    // sweep-flag: 0 = CCW in SVG (counter-clockwise), 1 = CW
    const sweepFlag = cw ? 1 : 0;
    path = `M${startX} ${startY} A${r} ${r} 0 0 ${sweepFlag} ${tipX} ${tipY}`;
  } else {
    // Legacy: flat half-arc
    const startX = cw ? cx - r : cx + r;
    const startY = cy - 4;
    const endX = cw ? cx + r : cx - r;
    const endY = cy - 4;
    const sweepFlag = cw ? 1 : 0;
    path = `M${startX} ${startY} A${r} ${r * 0.55} 0 0 ${sweepFlag} ${endX} ${endY}`;
  }

  return [
    `<g class="motion-annotation" data-motion-kind="limb_arc" data-motion-limb="${motion.limb}" data-motion-direction="${motion.direction}">`,
    markerDef,
    `<path d="${path}" stroke="${MOTION_STROKE}" stroke-width="3" fill="none" stroke-linecap="round" marker-end="url(#motion-arrow)"/>`,
    '</g>',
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
    return `<rect x="${round(point.x - size / 2)}" y="${round(point.y - size / 2)}" width="${size}" height="${size}" rx="2" fill="${HAND_FILL}" stroke="${stroke}" stroke-width="${strokeWidth}" data-joint="${escapeXml(jointName)}" data-part="hand"/>`;
  }
  if (FOOT_JOINTS.has(jointName)) {
    return `<circle cx="${point.x}" cy="${point.y}" r="${grounded ? 8 : 6}" fill="${FOOT_FILL}" stroke="${stroke}" stroke-width="${strokeWidth}" data-joint="${escapeXml(jointName)}" data-part="foot"/>`;
  }
  return `<circle cx="${point.x}" cy="${point.y}" r="${grounded ? 7 : 5}" fill="${JOINT_FILL}" stroke="${stroke}" stroke-width="${strokeWidth}" data-joint="${escapeXml(jointName)}"/>`;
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
  return roundToSvgPrecision(value);
}

function escapeXml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}
