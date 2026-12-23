import { useEffect, useRef, useState } from 'react';

export interface PortraitFrameProps {
  src: string;
  alt: string;
  caption?: string;
  meta?: string;
  aspectClass?: string;
  tone?: 'dark' | 'light';
  variant?: 'arch' | 'editorial';
}

function FourPointStar({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M12 0C12.9 7.2 16.8 11.1 24 12C16.8 12.9 12.9 16.8 12 24C11.1 16.8 7.2 12.9 0 12C7.2 11.1 11.1 7.2 12 0Z" />
    </svg>
  );
}

/**
 * Editorial portrait showcase tailored to Nandini's watercolor portraits:
 * - variant="arch" (Portrait 01): Clean modern stacked-card editorial frame
 *   (no oval crop, no dashed rings) with smooth scroll-in fan reveal and crisp tap zoom.
 * - variant="editorial" (Portrait 02): Soft tilted warm-linen gallery card.
 * Both disable browser long-press menus/dragging so holding plays only the animation.
 */
export function PortraitFrame({
  src,
  alt,
  caption,
  meta,
  aspectClass = 'aspect-[3/4]',
  tone = 'light',
  variant = 'editorial',
}: PortraitFrameProps) {
  const figureRef = useRef<HTMLElement | null>(null);
  const [failed, setFailed] = useState(false);
  const [active, setActive] = useState(false);
  const [revealed, setRevealed] = useState(false);

  const isFirstStyle = variant === 'arch';
  const isDark = tone === 'dark';

  useEffect(() => {
    const el = figureRef.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') {
      setRevealed(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setRevealed(true);
          io.disconnect();
        }
      },
      { threshold: 0.2 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  if (isFirstStyle) {
    return (
      <figure
        ref={figureRef}
        className={`mx-auto w-full max-w-[300px] sm:max-w-[322px] md:max-w-[350px] transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          revealed ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
        }`}
      >
        <div
          onClick={() => setActive((v) => !v)}
          onContextMenu={(e) => e.preventDefault()}
          onDragStart={(e) => e.preventDefault()}
          className="portrait-protected group relative mx-auto cursor-pointer select-none active:scale-[0.985] transition-transform duration-300 ease-out"
        >
          {/* Two clean fanned gallery cards behind the portrait that smoothly spread on reveal */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 -z-20 rounded-[22px] bg-[#2a2328] border border-[#e6d5b8]/14 shadow-[0_18px_40px_rgba(6,8,14,0.32)] transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              !revealed
                ? 'rotate-0 translate-x-0 translate-y-0 opacity-0'
                : active
                  ? 'rotate-0 translate-x-0 translate-y-0 opacity-100'
                  : '-rotate-[5deg] -translate-x-2.5 translate-y-1.5 opacity-100'
            }`}
          />
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 -z-10 rounded-[22px] bg-[#f0e3d6]/90 border border-[#e6d5b8]/40 shadow-[0_16px_38px_rgba(6,8,14,0.28)] transition-transform duration-700 delay-75 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              !revealed
                ? 'rotate-0 translate-x-0 translate-y-0 opacity-0'
                : active
                  ? 'rotate-0 translate-x-0 translate-y-0 opacity-100'
                  : 'rotate-[3.5deg] translate-x-2 translate-y-1 opacity-100'
            }`}
          />

          {/* Clean modern full-width rounded portrait card */}
          <div
            className={`relative overflow-hidden rounded-[22px] bg-[#faf3eb] shadow-[0_24px_58px_rgba(8,10,18,0.48)] ring-1 ring-[#fff8ef]/65 transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              revealed ? 'scale-100' : 'scale-[0.95]'
            }`}
          >
            <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#faf1e8]">
              {failed ? (
                <div className="flex h-full w-full items-center justify-center p-6 text-center font-serif italic text-xl text-[#6d3d46]">
                  Nandini
                </div>
              ) : (
                <img
                  src={src}
                  alt={alt}
                  draggable={false}
                  referrerPolicy="no-referrer"
                  loading="eager"
                  decoding="async"
                  onContextMenu={(e) => e.preventDefault()}
                  onDragStart={(e) => e.preventDefault()}
                  onError={() => setFailed(true)}
                  className={`portrait-protected pointer-events-none h-full w-full object-cover object-[50%_18%] mix-blend-multiply transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] brightness-[1.03] contrast-[1.05] saturate-[1.06] ${
                    active ? 'scale-[1.045]' : 'scale-100'
                  }`}
                />
              )}

              {/* Subtle bottom gradient inside image for soft finish */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-14"
                style={{
                  background:
                    'linear-gradient(to top, rgba(32, 18, 24, 0.16) 0%, transparent 100%)',
                }}
              />
            </div>
          </div>
        </div>

        {(caption || meta) && (
          <figcaption
            className="mt-5 flex flex-col items-center gap-1 text-center"
            style={{ textShadow: '0 2px 12px rgba(8, 10, 18, 0.65)' }}
          >
            {meta && (
              <span className="font-mono text-[10px] tracking-[0.22em] uppercase text-[#e6c69e]">
                {meta}
              </span>
            )}
            {caption && (
              <span className="font-serif italic text-[20px] leading-snug tracking-tight text-[#f8f0e4]">
                {caption}
              </span>
            )}
          </figcaption>
        )}
      </figure>
    );
  }

  // Portrait 02 — soft tilted warm-linen editorial card
  const outerShape = 'rounded-[30px]';
  const innerShape = 'rounded-[26px]';

  const backdropStyle = isDark
    ? {
        background:
          'radial-gradient(ellipse 84% 76% at 50% 44%, #fffdf9 0%, #f9ede2 60%, #e7c6bc 100%)',
      }
    : {
        background:
          'radial-gradient(ellipse 86% 78% at 50% 40%, #fffdfa 0%, #faede3 58%, #edd0c8 100%)',
      };

  const haloStyle = isDark
    ? {
        background:
          'radial-gradient(circle at 50% 42%, rgba(232, 186, 150, 0.28) 0%, rgba(186, 108, 120, 0.14) 44%, transparent 72%)',
      }
    : {
        background:
          'radial-gradient(circle at 50% 46%, rgba(214, 148, 134, 0.24) 0%, rgba(220, 178, 140, 0.12) 48%, transparent 74%)',
      };

  const offsetBorderClass = isDark
    ? 'border-[#e0b892]/40 translate-x-2.5 translate-y-2.5'
    : 'border-[#a7636c]/28 -translate-x-2 translate-y-2.5';

  const cardShellClass = isDark
    ? 'border-[#e6c9a8]/38 shadow-[0_26px_64px_rgba(6,8,16,0.52)]'
    : 'border-[#ffffff]/75 shadow-[0_22px_54px_rgba(92,50,48,0.18)]';

  const captionClass = isDark ? 'text-[#f0e5d6]' : 'text-[#312424]';
  const metaClass = isDark ? 'text-[#d8b48e]' : 'text-[#8e4652]';

  return (
    <figure
      ref={figureRef}
      className={`mx-auto w-full max-w-[318px] md:max-w-[356px] transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        revealed ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-5'
      }`}
    >
      <div
        onClick={() => setActive((v) => !v)}
        onContextMenu={(e) => e.preventDefault()}
        onDragStart={(e) => e.preventDefault()}
        className={`portrait-protected group relative cursor-pointer transition-transform duration-500 ease-out active:scale-[0.985] ${
          !active ? '-rotate-[1.1deg] hover:rotate-0' : 'rotate-0'
        }`}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-8 -z-20 rounded-full"
          style={haloStyle}
        />

        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 -z-10 border transition-transform duration-500 ease-out ${outerShape} ${offsetBorderClass} ${
            active ? '!translate-x-0 !translate-y-0 opacity-70' : ''
          }`}
        />

        <FourPointStar
          className={`pointer-events-none absolute -top-2.5 right-6 z-20 h-4 w-4 text-[#b36c6e] transition-transform duration-500 ${
            active ? 'scale-125 rotate-45' : ''
          }`}
        />
        <FourPointStar
          className="pointer-events-none absolute -bottom-2 left-8 z-20 h-2.5 w-2.5 text-[#c98f70]/85"
        />

        <div
          className={`relative overflow-hidden border p-[3px] ${outerShape} ${cardShellClass}`}
          style={{
            background:
              'linear-gradient(155deg, rgba(255, 252, 248, 0.92) 0%, rgba(226, 178, 168, 0.52) 55%, rgba(204, 152, 128, 0.45) 100%)',
          }}
        >
          <div
            className={`relative w-full overflow-hidden ${aspectClass} ${innerShape}`}
            style={backdropStyle}
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'radial-gradient(circle at 82% 18%, rgba(228, 166, 158, 0.26) 0%, transparent 52%)',
              }}
            />

            {failed ? (
              <div className="flex h-full w-full items-center justify-center p-6 text-center font-serif italic text-xl text-[#6d3d46]">
                Nandini
              </div>
            ) : (
              <img
                src={src}
                alt={alt}
                draggable={false}
                referrerPolicy="no-referrer"
                loading="eager"
                decoding="async"
                onContextMenu={(e) => e.preventDefault()}
                onDragStart={(e) => e.preventDefault()}
                onError={() => setFailed(true)}
                className={`portrait-protected pointer-events-none relative z-10 h-full w-full mix-blend-multiply transition-transform duration-700 ease-out brightness-[1.04] contrast-[1.06] saturate-[1.07] object-cover object-top ${
                  active ? 'scale-[1.04]' : ''
                }`}
              />
            )}

            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-16"
              style={{
                background:
                  'linear-gradient(to top, rgba(132, 68, 72, 0.14) 0%, transparent 100%)',
              }}
            />

            <div
              aria-hidden="true"
              className={`pointer-events-none absolute inset-1.5 z-20 border ${innerShape} border-[#8d4b52]/10`}
            />
          </div>
        </div>
      </div>

      {(caption || meta) && (
        <figcaption className="mt-4 flex flex-col items-center gap-1 text-center">
          {meta && (
            <span className={`font-mono text-[10px] tracking-[0.22em] uppercase ${metaClass}`}>
              {meta}
            </span>
          )}
          {caption && (
            <span className={`font-serif italic text-[19px] leading-snug tracking-tight ${captionClass}`}>
              {caption}
            </span>
          )}
        </figcaption>
      )}
    </figure>
  );
}
