import { useState } from 'react';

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
 * Modern editorial portrait showcase tailored to Nandini's watercolor portraits:
 * blends pure-white backgrounds seamlessly into luminous warm cream/blush auras
 * via mix-blend-multiply so zero harsh rectangular cutout or antique gilt mat appears.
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
  const [failed, setFailed] = useState(false);
  const [active, setActive] = useState(false);

  const isArch = variant === 'arch';
  const isDark = tone === 'dark';

  const outerShape = isArch ? 'rounded-t-[120px] rounded-b-[28px]' : 'rounded-[30px]';
  const innerShape = isArch ? 'rounded-t-[114px] rounded-b-[24px]' : 'rounded-[26px]';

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
    <figure className="mx-auto w-full max-w-[318px] md:max-w-[356px]">
      <div
        onClick={() => setActive((v) => !v)}
        onContextMenu={(e) => e.preventDefault()}
        onDragStart={(e) => e.preventDefault()}
        className={`portrait-protected group relative cursor-pointer transition-transform duration-500 ease-out active:scale-[0.985] ${
          !isArch && !active ? '-rotate-[1.1deg] hover:rotate-0' : 'rotate-0'
        }`}
      >
        {/* Ambient luminous glow behind the portrait matching the scene mood */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-8 -z-20 rounded-full"
          style={haloStyle}
        />

        {/* Delicate offset sculptural wireframe (modern gallery depth, zero wooden frame) */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 -z-10 border transition-transform duration-500 ease-out ${outerShape} ${offsetBorderClass} ${
            active ? '!translate-x-0 !translate-y-0 opacity-70' : ''
          }`}
        />

        {/* Delicate starlight glints echoing the 3D golden motes */}
        <FourPointStar
          className={`pointer-events-none absolute -top-2.5 z-20 h-4 w-4 transition-transform duration-500 ${
            isArch ? 'left-7 text-[#e6c69c]' : 'right-6 text-[#b36c6e]'
          } ${active ? 'scale-125 rotate-45' : ''}`}
        />
        <FourPointStar
          className={`pointer-events-none absolute z-20 h-2.5 w-2.5 ${
            isArch ? 'top-14 -right-2 text-[#f0d8b6]/80' : '-bottom-2 left-8 text-[#c98f70]/85'
          }`}
        />

        {/* Main borderless luminous portrait card */}
        <div
          className={`relative overflow-hidden border p-[3px] ${outerShape} ${cardShellClass}`}
          style={{
            background: isDark
              ? 'linear-gradient(155deg, rgba(236, 204, 168, 0.55) 0%, rgba(168, 108, 114, 0.25) 52%, rgba(236, 204, 168, 0.38) 100%)'
              : 'linear-gradient(155deg, rgba(255, 252, 248, 0.92) 0%, rgba(226, 178, 168, 0.52) 55%, rgba(204, 152, 128, 0.45) 100%)',
          }}
        >
          <div
            className={`relative w-full overflow-hidden ${aspectClass} ${innerShape}`}
            style={backdropStyle}
          >
            {/* Soft blush-gold inner halo behind the watercolor */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background: isArch
                  ? 'radial-gradient(circle at 50% 24%, rgba(234, 178, 146, 0.22) 0%, transparent 56%)'
                  : 'radial-gradient(circle at 82% 18%, rgba(228, 166, 158, 0.26) 0%, transparent 52%)',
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
                className={`portrait-protected pointer-events-none relative z-10 h-full w-full mix-blend-multiply transition-transform duration-700 ease-out brightness-[1.04] contrast-[1.06] saturate-[1.07] object-cover ${
                  isArch ? 'object-[58%_top]' : 'object-top'
                } ${active ? 'scale-[1.04]' : ''}`}
              />
            )}

            {/* Ultra-subtle bottom edge fade so the portrait melts cleanly into the theme */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-16"
              style={{
                background: isDark
                  ? 'linear-gradient(to top, rgba(28, 22, 30, 0.36) 0%, rgba(28, 22, 30, 0.08) 55%, transparent 100%)'
                  : 'linear-gradient(to top, rgba(132, 68, 72, 0.14) 0%, transparent 100%)',
              }}
            />

            {/* Minimal inner rim hairline for crisp luxury print finish */}
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute inset-1.5 z-20 border ${innerShape} ${
                isDark ? 'border-[#6d423e]/10' : 'border-[#8d4b52]/10'
              }`}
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
