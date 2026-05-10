import type { JointName, Vec3 } from '../domain/types.js';
import type { LandmarkSample } from './types.js';
import { confidenceAt, landmarkAt } from './pose-model.js';

export type RemappedLandmarks = {
  joints: Record<JointName, Vec3>;
  confidence: Record<JointName, number>;
};

type SourcePoint = {
  index: number;
  weight?: number;
};

const MAPPING: Record<JointName, readonly SourcePoint[]> = {
  head: [
    { index: 0, weight: 2 },
    { index: 2 },
    { index: 5 },
    { index: 7 },
    { index: 8 },
  ],
  neck: [{ index: 11 }, { index: 12 }],
  left_shoulder: [{ index: 11 }],
  right_shoulder: [{ index: 12 }],
  left_elbow: [{ index: 13 }],
  right_elbow: [{ index: 14 }],
  left_wrist: [{ index: 15 }],
  right_wrist: [{ index: 16 }],
  pelvis: [{ index: 23 }, { index: 24 }],
  left_hip: [{ index: 23 }],
  right_hip: [{ index: 24 }],
  left_knee: [{ index: 25 }],
  right_knee: [{ index: 26 }],
  left_ankle: [{ index: 27 }],
  right_ankle: [{ index: 28 }],
};

export function remapLandmarks33ToJoints(sample: LandmarkSample): RemappedLandmarks {
  const entries = Object.entries(MAPPING).map(([jointName, sources]) => {
    return [jointName, averageSources(sample, sources)] as const;
  });
  return {
    joints: Object.fromEntries(entries.map(([jointName, value]) => [jointName, value.point])) as Record<JointName, Vec3>,
    confidence: Object.fromEntries(entries.map(([jointName, value]) => [jointName, value.confidence])) as Record<JointName, number>,
  };
}

function averageSources(sample: LandmarkSample, sources: readonly SourcePoint[]): { point: Vec3; confidence: number } {
  let totalWeight = 0;
  let x = 0;
  let y = 0;
  let z = 0;
  let confidence = 0;

  for (const source of sources) {
    const weight = source.weight ?? 1;
    const landmark = landmarkAt(sample, source.index, `landmark_sample.landmarks[${source.index}]`);
    x += landmark.x * weight;
    y += landmark.y * weight;
    z += landmark.z * weight;
    confidence += confidenceAt(sample, source.index) * weight;
    totalWeight += weight;
  }

  return {
    point: { x: x / totalWeight, y: y / totalWeight, z: z / totalWeight },
    confidence: confidence / totalWeight,
  };
}
