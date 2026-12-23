import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  CakeSlice,
  Music,
  PartyPopper,
  RotateCcw,
  Sparkles,
  Volume2,
  Wind,
} from 'lucide-react';
import {
  computeCutProgress,
  getActiveCutIndex,
  getCuttingStage,
  getNextStageAfterCut,
  getRestingCutStage,
  isCutComplete,
  isCuttingFlowStage,
  type CakeStage,
} from '../keepsake/cakeLogic';
import { musicBox } from '../keepsake/musicBox';
import { CakeStage3D } from '../scene/CakeStage3D';

export interface CakeCelebrationPageProps {
  soundEnabled: boolean;
  onToggleSound: () => void;
  onEnsureSoundOn: () => void;
  onBack: () => void;
}

/**
 * Full-screen responsive 3D interactive birthday cake celebration.
 * - Exclusive cake-page music ("Happy Birthday to You") with zero letter waltz overlap
 * - Sculpted 3D "15" numeral candles that blow out with rising smoke
 * - Realistic 2-cut slicing: drag the knife down twice (left edge, then right edge)
 *   to free a real 3D layered red-velvet wedge slice!
 */
export function CakeCelebrationPage({
  soundEnabled,
  onToggleSound,
  onEnsureSoundOn,
  onBack,
}: CakeCelebrationPageProps) {
  const [stage, setStage] = useState<CakeStage>('candles');
  const [popWavePulse, setPopWavePulse] = useState(0);
  const [resetPulse, setResetPulse] = useState(0);
  const [burstCount, setBurstCount] = useState(0);

  const cutProgressRef = useRef(0);
  const cutRafRef = useRef<number | null>(null);
  const dragRef = useRef<{ startY: number; height: number; cutIndex: 1 | 2 } | null>(null);
  const timersRef = useRef<number[]>([]);
  const stageRef = useRef<CakeStage>('candles');

  useEffect(() => {
    stageRef.current = stage;
  }, [stage]);

  useEffect(() => {
    return () => {
      if (cutRafRef.current !== null) {
        cancelAnimationFrame(cutRafRef.current);
        cutRafRef.current = null;
      }
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
    };
  }, []);

  const schedule = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
  }, []);

  const completeCurrentCut = useCallback(() => {
    const cur = stageRef.current;
    const next = getNextStageAfterCut(cur);
    if (next === cur) return;

    cutProgressRef.current = 0;
    onEnsureSoundOn();

    if (next === 'cut-2') {
      setStage('cut-2');
      musicBox.playCakeSlice(false);
      return;
    }

    if (next === 'celebrating') {
      setStage('celebrating');
      musicBox.playCakeSlice(true);

      // Cheerful staggered balloon pop sounds matching the 3D bursts
      [0, 1, 2, 3].forEach((idx) => {
        schedule(() => {
          setBurstCount((c) => c + 1);
          musicBox.playBalloonPopVaried(idx * 2);
        }, 180 + idx * 240);
      });

      // Restart the isolated cake-page "Happy Birthday to You" music box phrase cleanly
      schedule(() => {
        musicBox.playBirthdaySong();
      }, 360);
    }
  }, [onEnsureSoundOn, schedule]);

  const handleBlowCandles = useCallback(() => {
    if (stageRef.current !== 'candles') return;
    onEnsureSoundOn();
    cutProgressRef.current = 0;
    setStage('cut-1');
    musicBox.playWishChime();
  }, [onEnsureSoundOn]);

  const handleBalloonPop = useCallback(
    (id: number) => {
      onEnsureSoundOn();
      setBurstCount((c) => c + 1);
      musicBox.playBalloonPopVaried(id);
    },
    [onEnsureSoundOn],
  );

  const handlePopWave = useCallback(() => {
    onEnsureSoundOn();
    setPopWavePulse((n) => n + 1);
    setBurstCount((c) => c + 3);
    [0, 1, 2].forEach((i) => {
      schedule(() => musicBox.playBalloonPopVaried(i + 1), i * 150);
    });
  }, [onEnsureSoundOn, schedule]);

  const handleAutoCut = useCallback(() => {
    const cur = stageRef.current;
    const cutIdx = getActiveCutIndex(cur);
    if (!cutIdx || cur === 'cutting-1' || cur === 'cutting-2') return;

    onEnsureSoundOn();
    setStage(getCuttingStage(cutIdx));
    const started = performance.now();
    const duration = 680;

    const step = (now: number) => {
      const t = Math.min(1, (now - started) / duration);
      cutProgressRef.current = 1 - Math.pow(1 - t, 3);
      if (t < 1) {
        cutRafRef.current = requestAnimationFrame(step);
      } else {
        cutRafRef.current = null;
        completeCurrentCut();
      }
    };
    cutRafRef.current = requestAnimationFrame(step);
  }, [completeCurrentCut, onEnsureSoundOn]);

  const handleReset = useCallback(() => {
    if (cutRafRef.current !== null) {
      cancelAnimationFrame(cutRafRef.current);
      cutRafRef.current = null;
    }
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
    cutProgressRef.current = 0;
    dragRef.current = null;
    setResetPulse((n) => n + 1);
    setStage('candles');
  }, []);

  const handleSwipeCutStart = useCallback((clientY: number, height: number) => {
    const cutIdx = getActiveCutIndex(stageRef.current);
    if (!cutIdx) return;
    dragRef.current = { startY: clientY, height, cutIndex: cutIdx };
    setStage(getCuttingStage(cutIdx));
  }, []);

  const handleSwipeCutMove = useCallback(
    (clientY: number) => {
      if (!dragRef.current) return;
      const progress = computeCutProgress(dragRef.current.startY, clientY, dragRef.current.height);
      cutProgressRef.current = progress;
      if (isCutComplete(progress)) {
        dragRef.current = null;
        completeCurrentCut();
      }
    },
    [completeCurrentCut],
  );

  const handleSwipeCutEnd = useCallback(() => {
    if (!dragRef.current) return;
    const { cutIndex } = dragRef.current;
    const progress = cutProgressRef.current;
    dragRef.current = null;
    if (isCutComplete(progress)) {
      completeCurrentCut();
    } else if (stageRef.current === 'cutting-1' || stageRef.current === 'cutting-2') {
      cutProgressRef.current = 0;
      setStage(getRestingCutStage(cutIndex));
    }
  }, [completeCurrentCut]);

  const activeCut = getActiveCutIndex(stage);
  const inCuttingFlow = isCuttingFlowStage(stage);

  return (
    <div
      data-testid="cake-celebration-page"
      data-cake-stage={stage}
      data-cut-step={activeCut ?? (stage === 'celebrating' ? 'done' : '0')}
      data-music-mode="cake"
      data-bursts={burstCount}
      className="relative flex min-h-[100svh] w-full flex-col justify-between overflow-hidden px-5 safe-pt safe-pb text-[#f6eee2]"
    >
      {/* Full-viewport interactive 3D Three.js Birthday Cake & Poppable Balloons */}
      <CakeStage3D
        stage={stage}
        cutProgressRef={cutProgressRef}
        popWavePulse={popWavePulse}
        resetPulse={resetPulse}
        onCandleTap={handleBlowCandles}
        onBalloonPop={handleBalloonPop}
        onSwipeCutStart={handleSwipeCutStart}
        onSwipeCutMove={handleSwipeCutMove}
        onSwipeCutEnd={handleSwipeCutEnd}
      />

      {/* Minimal top chrome */}
      <header className="pointer-events-none relative z-20 flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          data-testid="button-cake-back"
          className="pointer-events-auto inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#1a1115]/84 px-4 text-xs font-medium text-[#f2e7d8] border border-[#e6d5b8]/26 cursor-pointer active:scale-95 transition-transform"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back</span>
        </button>

        <button
          type="button"
          onClick={onToggleSound}
          aria-pressed={soundEnabled}
          aria-label={soundEnabled ? 'Pause birthday song' : 'Play birthday song'}
          data-testid="button-cake-sound"
          className={`pointer-events-auto inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 rounded-full px-3.5 text-xs font-medium cursor-pointer transition-colors ${
            soundEnabled
              ? 'bg-[#2e2120]/90 text-[#f2c897] border border-[#e2b98a]/55'
              : 'bg-[#1a1115]/84 text-[#f2e7d8] border border-[#e6d5b8]/26'
          }`}
        >
          {soundEnabled ? (
            <Volume2 className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Music className="h-4 w-4" aria-hidden="true" />
          )}
          <span className="hidden sm:inline">{soundEnabled ? 'Music on' : 'Play song'}</span>
        </button>
      </header>

      {/* Top headline floats gracefully above the 3D cake */}
      <div
        className="pointer-events-none relative z-20 mx-auto mt-2 max-w-md text-center"
        style={{ textShadow: '0 2px 16px rgba(14, 8, 12, 0.9)' }}
      >
        {stage === 'candles' && (
          <>
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#e0b892]">
              Make a birthday wish · 15th
            </p>
            <h1 className="mt-1 font-serif text-[clamp(1.95rem,7.5vw,2.7rem)] font-medium leading-[1.06] text-[#f8f0e4]">
              For you, Nandini.
            </h1>
            <p className="mt-1 text-[13.5px] text-[#dcd0c4]">
              Drag to spin · tap the 15 candles to blow them out
            </p>
          </>
        )}

        {(stage === 'cut-1' || stage === 'cutting-1') && (
          <>
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#e0b892]">
              First cut · 1 of 2
            </p>
            <h1 className="mt-1 font-serif text-[clamp(1.95rem,7.5vw,2.7rem)] font-medium leading-[1.06] text-[#f8f0e4]">
              Make the first slice.
            </h1>
            <p className="mt-1 text-[13.5px] text-[#dcd0c4]">
              Drag the knife down, or tap below
            </p>
          </>
        )}

        {(stage === 'cut-2' || stage === 'cutting-2') && (
          <>
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#f2c897]">
              Second cut · 2 of 2
            </p>
            <h1 className="mt-1 font-serif text-[clamp(1.95rem,7.5vw,2.7rem)] font-medium leading-[1.06] text-[#f8f0e4]">
              One more slice.
            </h1>
            <p className="mt-1 text-[13.5px] text-[#dcd0c4]">
              Drag down again to free your piece
            </p>
          </>
        )}

        {stage === 'celebrating' && (
          <>
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#f2c897]">
              Happy 15th Birthday
            </p>
            <h1 className="mt-1 font-serif text-[clamp(1.95rem,7.5vw,2.7rem)] font-medium leading-[1.06] text-[#fff6ea]">
              Happy Birthday, Nandini!
            </h1>
            <p className="mt-1 text-[13.5px] text-[#e4d7ca]">
              Spin to see inside · tap balloons to pop them
            </p>
          </>
        )}
      </div>

      {/* Wide breathing window frames the interactive 3D cake cleanly */}
      <div className="pointer-events-none flex-1 min-h-[34svh]" aria-hidden="true" />

      {/* Bottom thumb-zone controls */}
      <footer className="pointer-events-none relative z-20 mx-auto flex w-full max-w-sm flex-col gap-2.5 pt-2">
        {stage === 'candles' && (
          <button
            type="button"
            onClick={handleBlowCandles}
            data-testid="button-blow-candles"
            className="pointer-events-auto inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#d89c6f] via-[#e2b285] to-[#d49674] px-5 py-3 text-sm font-medium text-[#1b1212] shadow-lg active:scale-[0.98] transition-transform cursor-pointer"
          >
            <Wind className="h-4 w-4" aria-hidden="true" />
            <span>Blow out 15 candles</span>
          </button>
        )}

        {inCuttingFlow && (
          <button
            type="button"
            onClick={handleAutoCut}
            data-testid="button-slice-cake"
            className="pointer-events-auto inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#d89c6f] via-[#e2b285] to-[#d49674] px-5 py-3 text-sm font-medium text-[#1b1212] shadow-lg active:scale-[0.98] transition-transform cursor-pointer"
          >
            <CakeSlice className="h-4 w-4" aria-hidden="true" />
            <span>
              {activeCut === 2 ? 'Make second cut (2/2)' : 'Make first cut (1/2)'}
            </span>
          </button>
        )}

        {stage === 'celebrating' && (
          <div className="flex w-full gap-2.5">
            <button
              type="button"
              onClick={handlePopWave}
              data-testid="button-pop-wave"
              className="pointer-events-auto inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#d89c6f] via-[#e2b285] to-[#d49674] px-4 py-3 text-sm font-medium text-[#1b1212] shadow-lg active:scale-[0.98] transition-transform cursor-pointer"
            >
              <PartyPopper className="h-4 w-4" aria-hidden="true" />
              <span>Pop balloons</span>
            </button>
            <button
              type="button"
              onClick={handleReset}
              data-testid="button-cut-again"
              className="pointer-events-auto inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#1d1418]/88 px-4 py-3 text-sm font-medium text-[#f4e9dc] border border-[#e6d5b8]/28 active:scale-[0.98] transition-transform cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Cut again</span>
            </button>
          </div>
        )}

        <p
          className="flex items-center justify-center gap-1.5 text-center text-[11px] text-[#cbbab0]"
          style={{ textShadow: '0 1px 8px rgba(10,6,8,0.85)' }}
        >
          <Sparkles className="h-3 w-3 text-[#e0b892]" aria-hidden="true" />
          <span>
            {stage === 'celebrating'
              ? 'Made with all my love, Manish'
              : 'Tap balloons anytime to pop them'}
          </span>
        </p>
      </footer>
    </div>
  );
}
