import { LIGHTING_MOODS, type LightingMood, type Vec3Tuple } from './chapters';

export interface ScrollKeyframe {
  at: number; // normalized scroll progress 0..1
  mood: LightingMood;
  cameraPos: Vec3Tuple;
  cameraTarget: Vec3Tuple;
  mobilePos: Vec3Tuple;
  mobileTarget: Vec3Tuple;
  envelopeOpen: number; // 0 = closed, 1 = open
}

export const SCROLL_KEYFRAMES: readonly ScrollKeyframe[] = [
  {
    at: 0.0,
    mood: 'linen',
    cameraPos: { x: 0.0, y: 2.35, z: 4.15 },
    cameraTarget: { x: 0.0, y: 0.45, z: -0.15 },
    mobilePos: { x: 0.0, y: 2.95, z: 6.35 },
    mobileTarget: { x: 0.0, y: 1.05, z: -0.15 },
    envelopeOpen: 0.0,
  },
  {
    at: 0.2,
    mood: 'linen',
    cameraPos: { x: -4.95, y: 2.85, z: 3.15 },
    cameraTarget: { x: -5.85, y: 0.2, z: -0.35 },
    mobilePos: { x: -5.3, y: 3.25, z: 4.15 },
    mobileTarget: { x: -5.9, y: 0.12, z: -0.35 },
    envelopeOpen: 1.0,
  },
  {
    at: 0.42,
    mood: 'twilight',
    cameraPos: { x: -0.25, y: 2.1, z: -0.6 },
    cameraTarget: { x: 0.0, y: 1.28, z: -5.8 },
    mobilePos: { x: 0.0, y: 2.3, z: 0.6 },
    mobileTarget: { x: 0.0, y: 1.18, z: -5.8 },
    envelopeOpen: 1.0,
  },
  {
    at: 0.62,
    mood: 'linen',
    cameraPos: { x: 5.45, y: 2.08, z: 2.4 },
    cameraTarget: { x: 5.75, y: 1.28, z: -2.7 },
    mobilePos: { x: 5.6, y: 2.25, z: 3.6 },
    mobileTarget: { x: 5.75, y: 1.25, z: -2.7 },
    envelopeOpen: 1.0,
  },
  {
    at: 0.79,
    mood: 'linen',
    cameraPos: { x: 3.65, y: 3.15, z: 6.15 },
    cameraTarget: { x: 4.65, y: 0.25, z: 2.4 },
    mobilePos: { x: 4.2, y: 3.65, z: 7.5 },
    mobileTarget: { x: 4.65, y: 0.15, z: 2.4 },
    envelopeOpen: 1.0,
  },
  {
    at: 1.0,
    mood: 'candlelight',
    cameraPos: { x: 0.05, y: 2.45, z: 14.2 },
    cameraTarget: { x: 0.12, y: 1.18, z: 9.2 },
    mobilePos: { x: 0.15, y: 2.85, z: 18.2 },
    mobileTarget: { x: 0.15, y: 1.78, z: 9.2 },
    envelopeOpen: 1.0,
  },
];

export interface InterpolatedScrollPose {
  cameraPos: Vec3Tuple;
  cameraTarget: Vec3Tuple;
  dominantMood: LightingMood;
  fromMood: LightingMood;
  toMood: LightingMood;
  moodMix: number;
  envelopeOpen: number;
  isDark: boolean;
}

export function clampUnit(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

export function smoothstep01(t: number): number {
  const x = clampUnit(t);
  return x * x * (3 - 2 * x);
}

function lerpNum(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpVec3(a: Vec3Tuple, b: Vec3Tuple, t: number): Vec3Tuple {
  return {
    x: lerpNum(a.x, b.x, t),
    y: lerpNum(a.y, b.y, t),
    z: lerpNum(a.z, b.z, t),
  };
}

export function computeScrollProgress(
  scrollTop: number,
  scrollHeight: number,
  clientHeight: number,
): number {
  const scrollable = Math.max(1, scrollHeight - clientHeight);
  return clampUnit(scrollTop / scrollable);
}

export function interpolateScrollPose(
  progress: number,
  isMobile: boolean,
): InterpolatedScrollPose {
  const p = clampUnit(progress);
  let from = SCROLL_KEYFRAMES[0];
  let to = SCROLL_KEYFRAMES[SCROLL_KEYFRAMES.length - 1];

  for (let i = 0; i < SCROLL_KEYFRAMES.length - 1; i += 1) {
    const a = SCROLL_KEYFRAMES[i];
    const b = SCROLL_KEYFRAMES[i + 1];
    if (p >= a.at && p <= b.at) {
      from = a;
      to = b;
      break;
    }
  }

  const span = Math.max(0.0001, to.at - from.at);
  const rawT = clampUnit((p - from.at) / span);
  const eased = smoothstep01(rawT);

  const cameraPos = lerpVec3(
    isMobile ? from.mobilePos : from.cameraPos,
    isMobile ? to.mobilePos : to.cameraPos,
    eased,
  );
  const cameraTarget = lerpVec3(
    isMobile ? from.mobileTarget : from.cameraTarget,
    isMobile ? to.mobileTarget : to.cameraTarget,
    eased,
  );

  const dominantMood = eased < 0.5 ? from.mood : to.mood;
  const fromDark = LIGHTING_MOODS[from.mood].isDark;
  const toDark = LIGHTING_MOODS[to.mood].isDark;
  const isDark = eased < 0.5 ? fromDark : toDark;

  return {
    cameraPos,
    cameraTarget,
    dominantMood,
    fromMood: from.mood,
    toMood: to.mood,
    moodMix: eased,
    envelopeOpen: lerpNum(from.envelopeOpen, to.envelopeOpen, eased),
    isDark,
  };
}
