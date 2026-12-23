export interface BalloonSpec {
  id: number;
  xOffset: number;
  baseY: number;
  zOffset: number;
  radius: number;
  heightScale: number;
  colorHex: number;
  phase: number;
  driftAmp: number;
  speed: number;
}

export interface PetalSeed {
  x: number;
  y: number;
  z: number;
  scale: number;
  speedY: number;
  swayAmp: number;
  swayFreq: number;
  rotX: number;
  rotY: number;
  rotZ: number;
  spinY: number;
  tintIndex: number;
}

const BALLOON_HEX_PALETTE = [
  0xd48f88, // dusty coral
  0x79a49e, // heirloom sage teal
  0xd6b877, // champagne gold
  0xd9a9b5, // blush rose
  0xa95664, // vintage burgundy
  0xa89ab6, // soft lilac
] as const;

export function dampFactor(lambda: number, dt: number): number {
  if (dt <= 0 || lambda <= 0) return 0;
  return 1 - Math.exp(-lambda * Math.min(dt, 0.1));
}

export function dampValue(current: number, target: number, lambda: number, dt: number): number {
  return current + (target - current) * dampFactor(lambda, dt);
}

/** Deterministic seeded PRNG (mulberry32) so layouts and unit tests remain repeatable. */
export function createSeededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function generateBalloonSpecs(count = 8, seed = 2412): BalloonSpec[] {
  const rand = createSeededRandom(seed);
  const specs: BalloonSpec[] = [];
  const total = Math.max(1, count);
  for (let i = 0; i < total; i += 1) {
    const spread = total === 1 ? 0 : (i / (total - 1)) * 2 - 1;
    const ringSide = i % 2 === 0 ? 1 : -1;
    const xOffset = spread * 2.5 + (rand() - 0.5) * 0.45 + ringSide * 0.12;
    const zOffset = -0.95 - rand() * 1.45 + (i % 3 === 0 ? 0.55 : 0);
    const baseY = 1.95 + rand() * 1.65;
    specs.push({
      id: i,
      xOffset,
      baseY,
      zOffset,
      radius: 0.25 + rand() * 0.08,
      heightScale: 1.18 + rand() * 0.12,
      colorHex: BALLOON_HEX_PALETTE[i % BALLOON_HEX_PALETTE.length],
      phase: rand() * Math.PI * 2,
      driftAmp: 0.14 + rand() * 0.14,
      speed: 0.55 + rand() * 0.42,
    });
  }
  return specs;
}

export function generatePetalSeeds(count = 42, centerX = 5.75, centerZ = -2.7, seed = 1524): PetalSeed[] {
  const rand = createSeededRandom(seed);
  const seeds: PetalSeed[] = [];
  for (let i = 0; i < count; i += 1) {
    seeds.push({
      x: centerX + (rand() - 0.5) * 5.2,
      y: 0.25 + rand() * 4.2,
      z: centerZ + (rand() - 0.5) * 4.4,
      scale: 0.85 + rand() * 0.3, // +-15% variation
      speedY: 0.22 + rand() * 0.28,
      swayAmp: 0.18 + rand() * 0.24,
      swayFreq: 0.65 + rand() * 0.9,
      rotX: rand() * Math.PI,
      rotY: rand() * Math.PI * 2,
      rotZ: rand() * Math.PI,
      spinY: (rand() - 0.5) * 1.1,
      tintIndex: i % 4,
    });
  }
  return seeds;
}

export function calculateBalloonBobY(spec: BalloonSpec, elapsed: number): number {
  return spec.baseY + Math.sin(elapsed * spec.speed + spec.phase) * spec.driftAmp;
}

export function computeEnvelopeFlapAngle(activeChapter: number): number {
  // Closed gently on chapter 0, fully open from chapter 1 onwards
  return activeChapter === 0 ? -0.02 : -Math.PI * 0.62;
}
