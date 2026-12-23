import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, CakeSlice, Music, Sparkles, Volume2, PartyPopper } from 'lucide-react';
import nandiniSariUrl from './assets/images/nandini-sari.jpg';
import nandiniSmileUrl from './assets/images/nandini-smile.jpg';
import { CakeCelebrationPage } from './components/CakeCelebrationPage';
import { HandwrittenSignature } from './components/HandwrittenSignature';
import { PortraitFrame } from './components/PortraitFrame';
import { CHAPTERS } from './keepsake/chapters';
import { musicBox } from './keepsake/musicBox';
import { computeScrollProgress } from './keepsake/scrollChoreography';
import { HeirloomStage } from './scene/HeirloomStage';

const MEMORY_NOTES = CHAPTERS[4].memoryNotes ?? [];

export default function App() {
  const scrollProgressRef = useRef<number>(0);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const letterRef = useRef<HTMLElement | null>(null);

  // Always open on the main birthday letter by default; cake page opens only when tapped
  const [page, setPage] = useState<'letter' | 'cake'>('letter');
  const [isDarkHeader, setIsDarkHeader] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [candlesLit, setCandlesLit] = useState(true);
  const [wishGranted, setWishGranted] = useState(false);
  const [wishPulse, setWishPulse] = useState(0);
  const [popPulse, setPopPulse] = useState(0);

  // Clear any stale #cake hash on initial load so the letter always opens first,
  // and keep browser Back button synced once she opens the cake page
  useEffect(() => {
    if (window.location.hash === '#cake') {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    const onHash = () => {
      setPage(window.location.hash === '#cake' ? 'cake' : 'letter');
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  // Strictly isolate background music & tint Android Chrome status bar per page
  useEffect(() => {
    musicBox.setMode(page);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', page === 'cake' ? '#1b1115' : '#e6dccd');
    }
  }, [page]);

  // Passive scroll listener with cached layout metrics (zero layout reads per scroll frame on Android!)
  useEffect(() => {
    if (page !== 'letter') return;
    let cachedDocHeight = document.documentElement.scrollHeight;
    let cachedWinHeight = window.innerHeight;

    const updateScroll = () => {
      const scrollTop = window.scrollY || document.documentElement.scrollTop;
      const progress = computeScrollProgress(scrollTop, cachedDocHeight, cachedWinHeight);
      scrollProgressRef.current = progress;

      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${progress.toFixed(4)})`;
      }

      // Only flip header contrast at the two dark emotional bands (twilight & candlelight finale)
      const inDarkBand = (progress >= 0.34 && progress <= 0.54) || progress >= 0.85;
      setIsDarkHeader((prev) => (prev === inDarkBand ? prev : inDarkBand));
    };

    const measure = () => {
      cachedDocHeight = document.documentElement.scrollHeight;
      cachedWinHeight = window.innerHeight;
      updateScroll();
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(document.documentElement);
    window.addEventListener('scroll', updateScroll, { passive: true });
    window.addEventListener('resize', measure, { passive: true });
    return () => {
      ro.disconnect();
      window.removeEventListener('scroll', updateScroll);
      window.removeEventListener('resize', measure);
    };
  }, [page]);

  useEffect(() => {
    return () => {
      musicBox.dispose();
    };
  }, []);

  const handleToggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      musicBox.setEnabled(next);
      return next;
    });
  }, []);

  const handleEnsureSoundOn = useCallback(() => {
    setSoundEnabled((prev) => {
      if (!prev) {
        musicBox.setEnabled(true);
      }
      return true;
    });
  }, []);

  const handleOpenCakePage = useCallback(() => {
    // Switch mode BEFORE enabling audio so the letter waltz never bleeds into the Cake page
    musicBox.setMode('cake');
    handleEnsureSoundOn();
    window.location.hash = 'cake';
    setPage('cake');
    window.scrollTo(0, 0);
  }, [handleEnsureSoundOn]);

  const handleBackToLetter = useCallback(() => {
    musicBox.setMode('letter');
    if (window.location.hash === '#cake') {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    setPage('letter');
  }, []);

  const handleToggleWish = useCallback(() => {
    if (candlesLit) {
      setCandlesLit(false);
      setWishGranted(true);
      setWishPulse((n) => n + 1);
      musicBox.playWishChime();
    } else {
      setCandlesLit(true);
    }
  }, [candlesLit]);

  const handlePopBalloon = useCallback(() => {
    setPopPulse((n) => n + 1);
    musicBox.playBalloonPop();
  }, []);

  const scrollToLetter = useCallback(() => {
    letterRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const scrollToTop = useCallback(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  if (page === 'cake') {
    return (
      <CakeCelebrationPage
        soundEnabled={soundEnabled}
        onToggleSound={handleToggleSound}
        onEnsureSoundOn={handleEnsureSoundOn}
        onBack={handleBackToLetter}
      />
    );
  }

  const soundBtnClass = isDarkHeader
    ? soundEnabled
      ? 'bg-[#2a1f20]/90 text-[#f0caa0] border border-[#e2b98a]/50'
      : 'bg-[#1a1f2b]/88 text-[#f4ede1] border border-[#e6d5b8]/28'
    : soundEnabled
      ? 'bg-[#f4e5d2]/95 text-[#7a3542] border border-[#b87b5e]/50'
      : 'bg-[#f6efe3]/92 text-[#2b2221] border border-[#5f473e]/24';

  return (
    <div
      className="relative min-h-screen w-full overflow-x-clip"
      data-candles={candlesLit ? 'lit' : 'blown'}
      data-music={soundEnabled ? 'on' : 'off'}
      data-music-mode="letter"
      data-testid="nandini-scrollable-app"
    >
      {/* Fixed 3D heirloom background — pointer-events-none so Android thumb scrolling is instant & silky */}
      <HeirloomStage
        scrollProgressRef={scrollProgressRef}
        candlesLit={candlesLit}
        wishPulse={wishPulse}
        popPulse={popPulse}
      />

      {/* Hairline gold scroll progress bar */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 z-40 h-[2px] bg-transparent"
      >
        <div
          ref={progressBarRef}
          className="h-full w-full origin-left bg-[#b87b5e]"
          style={{ transform: 'scaleX(0)' }}
        />
      </div>

      {/* Ultra-minimal floating music toggle (44px touch target, zero scroll text collision) */}
      <div className="safe-pt pointer-events-none fixed right-3 top-0 z-30 md:right-8">
        <button
          type="button"
          onClick={handleToggleSound}
          aria-pressed={soundEnabled}
          aria-label={soundEnabled ? 'Pause background music' : 'Play background music'}
          data-testid="button-toggle-sound"
          className={`pointer-events-auto inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 rounded-full px-3.5 text-xs font-medium shadow-sm transition-colors cursor-pointer ${soundBtnClass}`}
        >
          {soundEnabled ? (
            <Volume2 className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Music className="h-4 w-4" aria-hidden="true" />
          )}
          <span className="hidden sm:inline">{soundEnabled ? 'Music on' : 'Play music'}</span>
          <span className="sr-only sm:hidden">{soundEnabled ? 'Music on' : 'Play music'}</span>
        </button>
      </div>

      {/* Continuous Scrollable Birthday Heirloom Content */}
      <main className="relative z-10 w-full">
        {/* 1. Opening Hero — frames the 3D wax-sealed envelope & sculpted hearts cleanly */}
        <section
          aria-label="Opening greeting"
          className="flex min-h-[100svh] flex-col items-center justify-between px-6 pt-20 pb-12 text-center md:pt-12 md:pb-8"
        >
          <div className="mx-auto max-w-md rounded-2xl bg-[#f7f0e4]/92 px-6 py-5 md:py-4 border border-[#6e5245]/14 shadow-[0_12px_32px_rgba(32,20,16,0.08)]">
            <p className="text-xs font-medium tracking-wide text-[#88404d]">
              24 December · To my favorite person
            </p>
            <h1
              className="mt-2 font-serif text-[clamp(2.85rem,11vw,4.6rem)] font-medium leading-[1.02] tracking-tight text-[#251d1d]"
              style={{ textWrap: 'balance' }}
            >
              For You.
            </h1>
            <p className="mt-2.5 text-[15px] leading-relaxed text-[#4b3f3b]">
              A few quiet things I’ve been holding in my heart for your birthday.
            </p>
          </div>

          {/* Open breathing window in the middle lets the 3D wax-sealed envelope & hearts shine */}
          <div className="h-40 md:h-52" aria-hidden="true" />

          <button
            type="button"
            onClick={scrollToLetter}
            data-testid="button-scroll-start"
            className="scroll-bob inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#f7f0e4]/88 px-5 py-2.5 text-xs font-medium tracking-wide text-[#5f3a40] border border-[#6e5245]/18 shadow-sm cursor-pointer"
          >
            <span>Scroll slowly</span>
            <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </section>

        {/* 2. The Letter */}
        <section
          ref={letterRef}
          aria-label="A letter for Nandini"
          className="px-5 py-20 md:py-28"
        >
          <article className="mx-auto max-w-[540px] rounded-2xl bg-[#f8f1e5]/93 p-7 md:p-11 border border-[#725347]/16 shadow-[0_18px_48px_rgba(32,20,16,0.12)]">
            <p className="text-xs font-medium tracking-wide text-[#88404d]">
              Read this slowly
            </p>
            <h2 className="mt-2 font-serif italic text-[clamp(2.35rem,7vw,3.15rem)] font-medium leading-none text-[#251d1d]">
              mi amor,
            </h2>
            <div className="my-5 h-px w-16 bg-[#88404d]/35" aria-hidden="true" />

            <p className="text-[15.5px] leading-[1.78] text-[#3c3230]">
              <span className="float-left mr-2.5 mt-1 font-serif text-[3.2rem] font-medium leading-[0.8] text-[#88404d]">
                I
              </span>
              am not always the best at saying everything I feel out loud. So I wanted to put it all down here instead. Just a quiet place to remind you exactly how much you mean to me.
            </p>

            <div className="mt-7 flex items-center justify-between border-t border-[#725347]/14 pt-4 text-xs text-[#705e55]">
              <span className="font-serif italic text-base text-[#88404d]">N</span>
              <span>24 · 12</span>
            </div>
          </article>
        </section>

        {/* 3. A Simple Truth — Twilight emotional peak + real watercolor sari portrait */}
        <section
          aria-label="A simple truth"
          className="px-5 py-24 md:py-32"
        >
          <div className="mx-auto flex max-w-4xl flex-col items-center gap-9 md:flex-row md:items-center md:gap-12">
            <div className="w-full md:w-1/2">
              <div className="mx-auto max-w-[420px] rounded-2xl bg-[#161c28]/95 p-7 md:p-9 border border-[#e6d5b8]/20 shadow-[0_18px_46px_rgba(4,6,12,0.34)] text-[#f5ede0]">
                <p className="text-xs font-medium tracking-wide text-[#d8b796]">
                  A simple truth
                </p>
                <blockquote className="mt-3 font-serif italic text-[clamp(1.65rem,5.5vw,2.2rem)] leading-[1.32] tracking-tight">
                  “No matter how many people I cross paths with, my eyes and heart will only ever look for you.”
                </blockquote>
                <div className="my-5 h-px w-12 bg-[#d8b796]/40" aria-hidden="true" />
                <p className="text-[15px] leading-[1.68] text-[#ddd3c4]">
                  You didn’t just walk into my life — you became the best part of it.
                </p>
              </div>
            </div>

            <div className="w-full md:w-1/2">
              <PortraitFrame
                src={nandiniSariUrl}
                alt="Watercolor portrait of Nandini in a red sari"
                meta="Portrait 01 · 24 · 12"
                caption="Somehow, it was always you."
                aspectClass="aspect-[2/3]"
                tone="dark"
                variant="arch"
              />
            </div>
          </div>
        </section>

        {/* 4. One Smile — Warm linen light + real smiling portrait + falling 3D petals */}
        <section
          aria-label="One smile"
          className="px-5 py-24 md:py-32"
        >
          <div className="mx-auto flex max-w-4xl flex-col-reverse items-center gap-9 md:flex-row md:items-center md:gap-12">
            <div className="w-full md:w-1/2">
              <PortraitFrame
                src={nandiniSmileUrl}
                alt="Nandini smiling in a red patterned outfit"
                meta="Portrait 02 · Always"
                caption="My favorite kind of calm."
                aspectClass="aspect-[3/4]"
                tone="light"
                variant="editorial"
              />
            </div>

            <div className="w-full md:w-1/2">
              <div className="mx-auto max-w-[420px] rounded-2xl bg-[#f8f1e5]/92 p-7 md:p-9 border border-[#6e5245]/14 shadow-[0_16px_42px_rgba(40,24,20,0.12)]">
                <p className="text-xs font-medium tracking-wide text-[#88404d]">
                  In simple words
                </p>
                <h2
                  className="mt-2 font-serif text-[clamp(2rem,6.5vw,2.75rem)] font-medium leading-[1.1] tracking-tight text-[#251d1d]"
                  style={{ textWrap: 'balance' }}
                >
                  One smile from you changes everything.
                </h2>
                <div className="my-4 h-px w-12 bg-[#88404d]/30" aria-hidden="true" />
                <p className="text-[15.5px] leading-[1.7] text-[#433936]">
                  No matter how chaotic my day gets, just thinking of you brings me instant peace.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 5. Little Things to Keep */}
        <section
          aria-label="Little things I hope you remember"
          className="px-5 py-20 md:py-28"
        >
          <div className="mx-auto max-w-2xl">
            <div className="mx-auto mb-8 max-w-md rounded-2xl bg-[#f8f1e5]/88 px-6 py-5 text-center border border-[#6e5245]/14 shadow-[0_10px_28px_rgba(32,20,16,0.08)]">
              <p className="text-xs font-medium tracking-wide text-[#88404d]">
                A few things to keep
              </p>
              <h2
                className="mt-2 font-serif text-[clamp(1.95rem,6vw,2.6rem)] font-medium leading-[1.1] text-[#251d1d]"
                style={{ textWrap: 'balance' }}
              >
                Little things I hope you remember.
              </h2>
              <p className="mt-2 text-sm text-[#66564f]">
                Small truths, pressed between the pages for later.
              </p>
            </div>

            <ol className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {MEMORY_NOTES.map((note, idx) => (
                <li
                  key={note}
                  className="rounded-2xl bg-[#f8f1e5]/93 p-6 border border-[#725347]/15 shadow-[0_12px_30px_rgba(32,20,16,0.09)]"
                >
                  <span className="font-mono text-xs tabular-nums text-[#88404d]">
                    0{idx + 1}
                  </span>
                  <p className="mt-2.5 font-serif italic text-[1.28rem] leading-[1.4] text-[#2c2322]">
                    {note}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* 6. Birthday Finale — Frames sculpted 3D "15", cake with glowing candles, and silk balloons */}
        <section
          aria-label="Birthday wish"
          className="safe-pb flex min-h-[100svh] flex-col items-center justify-between px-4 pt-[4.75rem] pb-5 sm:px-5 sm:pt-20 sm:pb-7 md:pb-12"
        >
          <div className="mx-auto w-full max-w-[440px] rounded-2xl bg-[#1a1517] px-5 py-4 md:p-8 text-center border border-[#e6d5b8]/22 shadow-[0_18px_46px_rgba(8,4,6,0.52)] text-[#f6eee2]">
            <p className="text-[11px] sm:text-xs font-medium tracking-wide text-[#e0b892]">
              To my favorite person · Turning 15
            </p>
            <h2
              className="mt-1 font-serif text-[clamp(1.85rem,6.8vw,3.15rem)] font-medium leading-[1.06] tracking-tight"
              style={{ textWrap: 'balance' }}
            >
              Happy birthday, Nandini.
            </h2>
            <div className="mx-auto my-2 h-px w-14 bg-[#e0b892]/40" aria-hidden="true" />
            <p className="text-[13px] sm:text-[13.5px] md:text-[15px] leading-[1.52] sm:leading-[1.58] text-[#e6ddd0]">
              I wish you the best of health, endless happiness, and all the success you deserve. May every dream you chase turn into reality. May you have lots of reasons to smile, and whatever you are wishing for, I hope it comes true.
            </p>
            <div className="mt-2.5 pt-2 border-t border-[#e6d5b8]/16">
              <p className="font-serif italic text-[13.5px] sm:text-sm text-[#c4b7ac]">with all my love,</p>
              <HandwrittenSignature />
            </div>

            {wishGranted && !candlesLit && (
              <p
                data-testid="wish-message"
                className="mt-2 text-[13px] font-medium text-[#e6c49f]"
              >
                May every quiet wish you made tonight come true, Nandini.
              </p>
            )}
          </div>

          {/* Open breathing window shows the 3D rose-gold "15", cake, candles & floating balloons */}
          <div className="min-h-[84px] flex-1 sm:min-h-[140px] md:min-h-[220px]" aria-hidden="true" />

          {/* Thumb-zone actions (all >= 48px touch height for effortless Android tapping) */}
          <div className="mx-auto flex w-full max-w-[460px] flex-col gap-2.5">
            <div className="flex w-full gap-2.5">
              <button
                type="button"
                onClick={handleToggleWish}
                data-testid="button-make-wish"
                className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#251c20]/90 px-4 py-3 text-sm font-medium text-[#f4ebe0] border border-[#e6d5b8]/28 shadow-md transition-colors hover:bg-[#31262b] active:scale-[0.98] cursor-pointer"
              >
                <Sparkles className="h-4 w-4 text-[#e2b98a]" aria-hidden="true" />
                <span>{candlesLit ? 'Make a wish' : 'Relight candles'}</span>
              </button>

              <button
                type="button"
                onClick={handlePopBalloon}
                data-testid="button-pop-balloon"
                className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#1f191c]/88 px-4 py-3 text-sm font-medium text-[#f4ebe0] border border-[#e6d5b8]/28 shadow-md transition-colors hover:bg-[#2c2327] active:scale-[0.98] cursor-pointer"
              >
                <PartyPopper className="h-4 w-4 text-[#e2b98a]" aria-hidden="true" />
                <span>Pop balloon</span>
              </button>
            </div>

            <button
              type="button"
              onClick={scrollToTop}
              data-testid="button-back-top"
              className="mx-auto inline-flex min-h-[44px] items-center gap-1.5 px-4 py-1 text-xs font-medium text-[#d4c8ba] transition-colors hover:text-[#f6eee2] cursor-pointer"
            >
              <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Back to top</span>
            </button>

            <button
              type="button"
              onClick={handleOpenCakePage}
              data-testid="button-open-cake-page"
              className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#d89c6f] via-[#e2b285] to-[#d49674] px-5 py-3.5 text-sm font-medium text-[#1b1212] shadow-lg transition-transform hover:brightness-105 active:scale-[0.98] cursor-pointer"
            >
              <CakeSlice className="h-4 w-4" aria-hidden="true" />
              <span>Cut the birthday cake</span>
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}
