"use client";

import { useState } from "react";
import Image from "next/image";
import { Maximize2, Play, Volume2, X } from "lucide-react";

const HERO_YOUTUBE_VIDEO_ID = "wnz9Wa_kK6c";

export type CascHeroVideoPanelProps = {
  isPlaying: boolean;
  muted?: boolean;
  onPlay: () => void;
  onClose: () => void;
  badgeText: string;
  playAriaLabel: string;
  closeAriaLabel: string;
};

export default function CascHeroVideoPanel({
  isPlaying,
  muted = false,
  onPlay,
  onClose,
  badgeText,
  playAriaLabel,
  closeAriaLabel,
}: CascHeroVideoPanelProps) {
  const [posterSrc, setPosterSrc] = useState(
    `https://i.ytimg.com/vi/${HERO_YOUTUBE_VIDEO_ID}/maxresdefault.jpg`,
  );

  if (isPlaying) {
    return (
      <div className="relative w-full h-full min-h-[280px] sm:min-h-[360px] lg:min-h-full bg-gradient-to-br from-[#1A365D] via-[#142A49] to-[#0F213B] p-4 sm:p-6 lg:ps-20 xl:ps-24 lg:pe-6 flex items-center justify-center">
        <button
          type="button"
          onClick={onClose}
          aria-label={closeAriaLabel}
          className="absolute top-3.5 end-3.5 z-20 size-9 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-white flex items-center justify-center backdrop-blur-sm transition-colors cursor-pointer"
        >
          <X className="size-4" />
        </button>

        <div className="w-full aspect-video">
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${HERO_YOUTUBE_VIDEO_ID}?autoplay=1&mute=${muted ? "1" : "0"}&rel=0&modestbranding=1&playsinline=1`}
            title="The CASC Academy Introduction"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            className="w-full h-full rounded-xl border border-[#D4AF37]/30 shadow-2xl bg-black"
          />
        </div>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={onPlay}
      aria-label={playAriaLabel}
      className="group relative block w-full h-full min-h-[280px] sm:min-h-[360px] lg:min-h-full text-start cursor-pointer overflow-hidden bg-gradient-to-br from-[#1A365D] via-[#142A49] to-[#0F213B] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]"
    >
      <Image
        src={posterSrc}
        alt={playAriaLabel}
        fill
        priority
        sizes="(max-width: 1024px) 100vw, 48vw"
        onError={() => {
          const fallback = `https://i.ytimg.com/vi/${HERO_YOUTUBE_VIDEO_ID}/hqdefault.jpg`;
          if (posterSrc !== fallback) {
            setPosterSrc(fallback);
          }
        }}
        className="object-cover object-right transition-transform duration-700 group-hover:scale-[1.03]"
      />

      {/* Studio Navy Vignette */}
      <div
        className="absolute inset-0 bg-gradient-to-t from-[#071222]/85 via-[#0B192C]/25 to-[#071222]/40 pointer-events-none"
        aria-hidden="true"
      />

      {/* Top Floating Cream Badge */}
      <div className="absolute top-5 start-5 lg:start-20 z-10 inline-flex items-center gap-2 rounded-full bg-[#FAF6EC]/95 border border-[#E2D3B0]/80 px-3.5 py-1.5 text-xs font-semibold text-[#122640] shadow-md pointer-events-none">
        <span
          className="size-2 rounded-full bg-[#D4AF37] shrink-0"
          aria-hidden="true"
        />
        <span>{badgeText}</span>
      </div>

      {/* Centered Frosted Play Button */}
      <div
        className="absolute inset-0 z-10 flex items-center justify-center pointer-events-none"
        aria-hidden="true"
      >
        <div className="size-18 sm:size-20 rounded-full bg-[#0F213A]/65 backdrop-blur-md border-2 border-white/80 text-white shadow-2xl flex items-center justify-center transition-transform duration-300 group-hover:scale-105">
          <Play className="size-7 sm:size-8 fill-current ms-1" />
        </div>
      </div>

      {/* Decorative Studio Preview Scrubber Bar */}
      <div
        className="absolute inset-x-0 bottom-0 z-10 px-5 pb-4 pt-8 lg:ps-20 lg:pe-6 bg-gradient-to-t from-[#071222]/90 via-[#071222]/45 to-transparent pointer-events-none"
        aria-hidden="true"
      >
        <div className="flex items-center gap-3 text-white/90">
          <div className="size-7 rounded-full bg-white text-[#122640] flex items-center justify-center shrink-0 shadow-xs">
            <Play className="size-3.5 fill-current ms-0.5" />
          </div>
          <div className="flex-1 h-1 rounded-full bg-white/25 overflow-hidden">
            <div className="w-1/3 h-full rounded-full bg-[#D4AF37]" />
          </div>
          <div className="flex items-center gap-2 text-white/75 shrink-0">
            <Volume2 className="size-3.5" />
            <Maximize2 className="size-3.5" />
          </div>
        </div>
      </div>
    </button>
  );
}
