export const PROJECTION_PADDING_RATIO = 0.08;
export const MIN_PROJECTION_SPAN = 0.001;
export const SVG_ROUND_DECIMALS = 3;
export const GROUND_CONTACT_Y_TOLERANCE = 0.12;
export const GINGA_BASE_WIDTH_RATIO = 1.05;

export function roundToDecimals(value: number, decimals: number): number {
  const scale = 10 ** decimals;
  return Math.round(value * scale) / scale;
}

export function roundToSvgPrecision(value: number): number {
  return roundToDecimals(value, SVG_ROUND_DECIMALS);
}

