"use client";
const HERO_YOUTUBE_VIDEO_ID = "wnz9Wa_kK6c";

export default function CascHeroVideoPanel() {
  return (
    <div className="relative w-full h-full min-h-[260px] sm:min-h-[360px] lg:min-h-full bg-gradient-to-br from-[#1A365D] via-[#142A49] to-[#0F213B] p-4 sm:p-6 lg:ps-14 xl:ps-16 lg:pe-6 xl:pe-8 flex items-center justify-center">
      <div className="w-full aspect-video">
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${HERO_YOUTUBE_VIDEO_ID}?autoplay=1&mute=0&rel=0&modestbranding=1&playsinline=1`}
          title="The CASC Academy Introduction"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          className="w-full h-full rounded-2xl border border-[#D4AF37]/30 shadow-2xl bg-black"
        />
      </div>
    </div>
  );
}
