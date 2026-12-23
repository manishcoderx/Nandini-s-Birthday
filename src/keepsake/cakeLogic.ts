export type CakeStage = 'candles' | 'cut-1' | 'cutting-1' | 'cut-2' | 'cutting-2' | 'celebrating';

export interface CakeBalloonSeed {
  id: number;
  leftPct: number;
  size: number;
  color: string;
  accent: string;
  floatDurationSec: number;
  delaySec: number;
  swayPx: number;
}

const BALLOON_PALETTE: ReadonlyArray<{ color: string; accent: string }> = [
  { color: '#d87b88', accent: '#f7c8cf' }, // blush rose
  { color: '#e1b57f', accent: '#fae6c8' }, // champagne gold
  { color: '#c48ea8', accent: '#f0dae4' }, // dusty mauve
  { color: '#9ab9b2', accent: '#dcebe7' }, // sage mist
  { color: '#f2dfd0', accent: '#fffaf4' }, // silk ivory
  { color: '#a85360', accent: '#e098a3' }, // velvet burgundy
];

export const SLICE_COMPLETE_THRESHOLD = 0.62;

/**
 * Normalizes a vertical or diagonal swipe gesture over the cake area into [0, 1].
 */
export function computeCutProgress(startY: number, currentY: number, cakeHeightPx: number): number {
  const safeHeight = Math.max(80, cakeHeightPx);
  const deltaY = Math.max(0, currentY - startY);
  return Math.max(0, Math.min(1, deltaY / (safeHeight * 0.52)));
}

export function isCutComplete(progress: number): boolean {
  return progress >= SLICE_COMPLETE_THRESHOLD;
}

export function isCuttingFlowStage(stage: CakeStage): boolean {
  return stage === 'cut-1' || stage === 'cutting-1' || stage === 'cut-2' || stage === 'cutting-2';
}

export function getActiveCutIndex(stage: CakeStage): 1 | 2 | null {
  if (stage === 'cut-1' || stage === 'cutting-1') return 1;
  if (stage === 'cut-2' || stage === 'cutting-2') return 2;
  return null;
}

export function getCuttingStage(index: 1 | 2): CakeStage {
  return index === 1 ? 'cutting-1' : 'cutting-2';
}

export function getRestingCutStage(index: 1 | 2): CakeStage {
  return index === 1 ? 'cut-1' : 'cut-2';
}

export function getNextStageAfterCut(stage: CakeStage): CakeStage {
  if (stage === 'cut-1' || stage === 'cutting-1') return 'cut-2';
  if (stage === 'cut-2' || stage === 'cutting-2') return 'celebrating';
  return stage;
}

/**
 * Deterministic background balloon field tailored to portrait mobile screens.
 */
export function generateCakeBalloons(count: number, seed = 2412): CakeBalloonSeed[] {
  let state = seed >>> 0;
  const rand = () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0xffffffff;
  };

  const out: CakeBalloonSeed[] = [];
  for (let i = 0; i < count; i += 1) {
    const swatch = BALLOON_PALETTE[i % BALLOON_PALETTE.length];
    const slot = (i + 0.5) / count;
    const jitter = (rand() - 0.5) * (0.75 / count);
    const leftPct = Math.max(6, Math.min(94, (slot + jitter) * 100));
    out.push({
      id: i,
      leftPct,
      size: 46 + Math.round(rand() * 24),
      color: swatch.color,
      accent: swatch.accent,
      floatDurationSec: 4.8 + rand() * 3.0,
      delaySec: -rand() * 4.5,
      swayPx: 8 + rand() * 10,
    });
  }
  return out;
}
