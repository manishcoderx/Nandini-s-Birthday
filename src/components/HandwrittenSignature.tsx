import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Handcrafted, imperfect fountain-pen signature spelling "Manish"
 * drawn slowly stroke-by-stroke (~6.3s total) with natural human pauses.
 * Triggers once scrolled into view and replays smoothly on tap.
 */
export function HandwrittenSignature() {
  const containerRef = useRef<HTMLButtonElement | null>(null);
  const [drawKey, setDrawKey] = useState(0);
  const [hasStarted, setHasStarted] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    if (typeof IntersectionObserver === 'undefined') {
      setHasStarted(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setHasStarted(true);
          observer.disconnect();
        }
      },
      { threshold: 0.35 },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const handleReplay = useCallback(() => {
    setHasStarted(true);
    setDrawKey((k) => k + 1);
  }, []);

  // After finishing the ~6.7s slow signature write, pause 6 seconds and replay automatically
  useEffect(() => {
    if (!hasStarted) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const timer = window.setTimeout(() => {
      setDrawKey((k) => k + 1);
    }, 6700 + 6000);
    return () => window.clearTimeout(timer);
  }, [hasStarted, drawKey]);

  return (
    <button
      ref={containerRef}
      type="button"
      onClick={handleReplay}
      aria-label="Manish handwritten signature (tap to replay)"
      data-testid="signature-manish"
      data-signature-state={hasStarted ? 'writing' : 'waiting'}
      className="group mx-auto mt-0.5 flex min-h-[44px] w-full max-w-[146px] sm:max-w-[158px] items-center justify-center cursor-pointer select-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#e0b892]/70 rounded-lg px-1.5 py-0.5"
    >
      <span className="sr-only">Manish</span>
      <svg
        key={drawKey}
        viewBox="0 0 320 96"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className={`h-auto w-full overflow-visible ${hasStarted ? 'sig-active' : 'sig-idle'}`}
        style={{
          filter: 'drop-shadow(0 1px 6px rgba(232, 190, 140, 0.24))',
        }}
      >
        {/* 1. Expressive slightly tilted imperfect "M" */}
        <path
          d="M22 57 C19 63, 25 69, 34 62 C44 53, 52 24, 59 17 C64 12, 65 20, 62 34 C59 48, 55 60, 56 64 C57 67, 67 51, 79 34 C86 24, 91 18, 93 22 C96 27, 89 49, 90 59 C91 66, 99 66, 111 54"
          stroke="#f8efe2"
          strokeWidth="3.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          pathLength="100"
          className="sig-stroke sig-s1"
        />

        {/* 2. Connected natural cursive "anish" with slight upward slant and human wobble */}
        <path
          d="M111 54 C121 44, 134 40, 136 45 C137 49, 121 63, 116 61 C111 59, 120 44, 132 45 C139 46, 134 60, 139 61 C146 62, 154 45, 160 44 C165 43, 159 58, 161 60 C163 62, 173 45, 179 44 C185 43, 178 59, 183 60 C189 61, 198 49, 203 41 C206 37, 203 43, 200 52 C198 58, 202 61, 211 54 C219 48, 227 39, 232 41 C236 42, 228 48, 227 51 C226 55, 235 55, 234 60 C233 65, 221 65, 217 61 C215 59, 229 56, 241 47 C252 38, 267 20, 268 15 C269 10, 261 17, 255 34 C250 48, 246 60, 248 61 C250 62, 261 45, 268 44 C273 43, 267 57, 272 59 C279 61, 291 53, 303 44"
          stroke="#f8efe2"
          strokeWidth="3.0"
          strokeLinecap="round"
          strokeLinejoin="round"
          pathLength="100"
          className="sig-stroke sig-s2"
        />

        {/* 3. Imperfect quick fountain-pen dot over the "i" */}
        <path
          d="M206 27 C207 26.2, 208.5 26.5, 209.2 27.6"
          stroke="#f8efe2"
          strokeWidth="4.2"
          strokeLinecap="round"
          pathLength="100"
          className="sig-stroke sig-s3"
        />

        {/* 4. Slow tilted antique-gold signature flourish underneath */}
        <path
          d="M34 80 C92 75, 168 72, 228 73 C258 73.5, 282 70, 296 65"
          stroke="#e2b98a"
          strokeWidth="2.35"
          strokeLinecap="round"
          strokeLinejoin="round"
          pathLength="100"
          className="sig-stroke sig-s4"
        />
      </svg>
    </button>
  );
}
