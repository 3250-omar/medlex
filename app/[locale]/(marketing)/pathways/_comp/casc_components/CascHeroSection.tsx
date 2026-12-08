"use client";

import { useState } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { Download, GraduationCap, Layers, Monitor, Users } from "lucide-react";
import type { EnrolledCourse } from "../../../_apiCalls/academyQueries";
import { trackEvent } from "@/lib/analytics/events";
import { useCascPricing } from "./CascPricingContext";
import EnrolOrContinue from "./EnrolOrContinue";
import CascHeroVideoPanel from "./CascHeroVideoPanel";

type Props = {
  cascEnrolment?: EnrolledCourse;
  continueSlug?: string | null;
  courseData?: { price: number; currency: string } | null;
};

export default function CascHeroSection({
  cascEnrolment,
  continueSlug,
  courseData,
}: Props) {
  const locale = useLocale();
  const t = useTranslations("cascHero");
  const isAr = locale === "ar";

  const [isVideoPlaying, setIsVideoPlaying] = useState(true);
  const [autoMuted, setAutoMuted] = useState(false);

  const pricing = useCascPricing();
  const coursePrice = pricing?.coursePrice ?? courseData?.price ?? 147;
  const formatPrice =
    pricing?.formatPrice ??
    ((amount: number) =>
      new Intl.NumberFormat(isAr ? "ar-EG" : "en-GB", {
        style: "currency",
        currency: courseData?.currency || "GBP",
        maximumFractionDigits: 0,
      }).format(amount));

  const handleStartVideo = () => {
    trackEvent("click_cta_watch_video", {
      video_id: "wnz9Wa_kK6c",
      pathway: "casc-academy",
      placement: "casc_hero",
      source: "video_poster",
      locale,
    });
    setAutoMuted(false);
    setIsVideoPlaying(true);
  };

  const steps = [
    {
      icon: Monitor,
      title: t("step1Title"),
      desc: t("step1ShortDesc"),
    },
    {
      icon: Layers,
      title: t("step2Title"),
      desc: t("step2ShortDesc"),
    },
    {
      icon: Users,
      title: t("step3Title"),
      desc: t("step3ShortDesc"),
    },
  ];

  return (
    <section className="relative text-char flex flex-col justify-between min-h-[calc(100vh-125px)] min-h-[calc(100dvh-125px)] bg-[#FAF8F5] border-b border-hair overflow-hidden">
      {/* Split Hero Area */}
      <div className="relative flex-1 grid grid-cols-1 lg:grid-cols-12 items-stretch">
        {/* Left Porcelain Content Panel */}
        <div className="lg:col-span-7 flex flex-col justify-center py-10 sm:py-14 lg:py-16 px-8 sm:px-14 lg:ps-20 xl:ps-28 2xl:ps-36 lg:pe-12 xl:pe-16">
          <div className="w-full">
            {/* Kicker Pill Badge */}
            <div className="inline-flex items-center gap-2 rounded-full bg-[#F6F2E6] border border-[#E5DEC9] px-3.5 py-1.5 text-xs font-medium text-[#8A6D2B] mb-5">
              <GraduationCap
                className="w-3.5 h-3.5 text-[#B08D2A] shrink-0"
                aria-hidden="true"
              />
              <span>{t("kicker")}</span>
            </div>

            {/* Main Serif Heading */}
            <h1 className="font-serif text-3xl sm:text-5xl lg:text-[50px] xl:text-[54px] font-bold leading-[1.12] tracking-tight text-[#1A365D]!">
              {t("titlePrefix")}
              <span className="relative inline-block italic font-serif font-semibold text-[#B08D2A]">
                {t("titleHighlight")}
                <svg
                  viewBox="0 0 220 14"
                  fill="none"
                  aria-hidden="true"
                  className="absolute -bottom-1.5 start-0 w-full h-3 text-[#D4AF37] pointer-events-none"
                >
                  <path
                    d="M3 10.5C68 3.5 148 2.5 217 8.5"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
              {t("titleSuffix")}
            </h1>

            {/* Subtitle */}
            <p className="mt-5 max-w-2xl font-sans text-base sm:text-[17px] leading-relaxed text-[#424C59]">
              {t("heroSubtitleShort")}
            </p>

            {/* 3 Icon-Topped Steps */}
            <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-6">
              {steps.map((step, idx) => {
                const StepIcon = step.icon;
                return (
                  <div key={idx} className="space-y-2">
                    <div className="flex items-center gap-3">
                      <div className="size-9 rounded-full bg-white border border-[#E5DEC9] text-[#B08D2A] flex items-center justify-center shrink-0 shadow-xs">
                        <StepIcon className="w-4 h-4" aria-hidden="true" />
                      </div>
                      {idx < 2 && (
                        <div
                          className="hidden sm:block flex-1 h-px bg-[#E5DEC9]"
                          aria-hidden="true"
                        />
                      )}
                    </div>
                    <h2 className="font-sans text-sm font-bold text-[#1A365D]! pt-0.5">
                      {step.title}
                    </h2>
                    <p className="font-sans text-xs leading-relaxed text-[#5C636C]">
                      {step.desc}
                    </p>
                  </div>
                );
              })}
            </div>

            {/* Workbook Callout */}
            <div className="mt-7 border-s-[2.5px] border-[#D4AF37] ps-3.5 py-0.5 text-xs sm:text-[13.5px] text-[#424C59] max-w-2xl">
              <strong className="font-bold text-[#1A365D]">
                {t("workbookTitle")}
              </strong>{" "}
              <span>{t("workbookDesc")}</span>
            </div>

            {/* 3-Button CTA Row */}
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <EnrolOrContinue
                className="btn !bg-[#D4AF37] hover:!bg-[#C59F2B] !text-[#1A365D] !min-h-12 !px-6 font-bold text-sm !rounded-xl transition-transform hover:-translate-y-0.5 shadow-sm inline-flex items-center justify-center cursor-pointer"
                label={
                  coursePrice
                    ? isAr
                      ? `ابدأ الآن — ${formatPrice(coursePrice)}`
                      : `Enrol — ${formatPrice(coursePrice)}`
                    : undefined
                }
                cascEnrolment={cascEnrolment}
                continueSlug={continueSlug}
                locale={locale}
                courseData={courseData}
                placement="casc_hero"
              />

              <Link
                href={`/${locale}/academy/preview/station-7-2`}
                onClick={() =>
                  trackEvent("click_cta_free_station", {
                    station_slug: "station-7-2",
                    pathway: "casc-academy",
                    placement: "casc_hero",
                    locale,
                  })
                }
                className="btn bg-white hover:bg-[#FAF8F5] border border-[#DDD4C0] hover:border-[#1A365D]/40 text-[#1A365D] !min-h-12 !px-5 font-semibold text-sm !rounded-xl transition-transform hover:-translate-y-0.5 shadow-xs inline-flex items-center justify-center"
              >
                {t("tryStationCta")}
              </Link>

              <a
                href="/gifts/MedLex_CASC_Academy_Course_Guide.pdf"
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  trackEvent("download_course_guide", {
                    file_name: "MedLex_CASC_Academy_Course_Guide.pdf",
                    pathway: "casc-academy",
                    placement: "casc_hero",
                    locale,
                  })
                }
                className="btn bg-white hover:bg-[#FAF8F5] border border-[#DDD4C0] hover:border-[#1A365D]/40 text-[#1A365D] !min-h-12 !px-5 font-semibold text-sm !rounded-xl transition-transform hover:-translate-y-0.5 shadow-xs inline-flex items-center gap-2"
              >
                <Download className="w-4 h-4 shrink-0" />
                <span>{t("downloadProspectus")}</span>
              </a>
            </div>

            {/* Micro-reassurance */}
            <p className="mt-5 text-xs text-[#6B7280]">{t("heroSubNote")}</p>
          </div>
        </div>

        {/* Right Oxford/Midnight Navy Studio Video Panel with Sweeping Gold Curve */}
        <div className="lg:col-span-5 relative bg-gradient-to-br from-[#1A365D] via-[#142A49] to-[#0F213B] min-h-[300px] sm:min-h-[380px] lg:min-h-full">
          {/* Curved Gold-Edged Divider (Desktop) */}
          <svg
            viewBox="0 0 100 600"
            preserveAspectRatio="none"
            aria-hidden="true"
            className="hidden lg:block absolute inset-y-0 start-0 w-24 xl:w-28 h-full z-20 pointer-events-none rtl:-scale-x-100"
          >
            <path
              d="M0,0 L76,0 C14,170 14,430 76,600 L0,600 Z"
              fill="#FAF8F5"
            />
            <path
              d="M76,0 C14,170 14,430 76,600"
              stroke="#E7D4A3"
              strokeWidth="6"
              fill="none"
            />
            <path
              d="M76,0 C14,170 14,430 76,600"
              stroke="#D4AF37"
              strokeWidth="2.5"
              fill="none"
            />
          </svg>

          <CascHeroVideoPanel
            isPlaying={isVideoPlaying}
            muted={autoMuted}
            onPlay={handleStartVideo}
            onClose={() => setIsVideoPlaying(false)}
            badgeText={t("videoBadge")}
            playAriaLabel={t("videoPlayLabel")}
            closeAriaLabel={t("videoCloseLabel")}
          />
        </div>
      </div>

      {/* In-page Sub-navigation Bar */}
      <div className="relative z-10 border-t border-hair bg-white/95 backdrop-blur-md">
        <div className="mx-auto w-full px-6 sm:px-8 lg:max-w-6xl lg:px-10 py-3 sm:py-3.5 flex items-center justify-between gap-4 overflow-x-auto no-scrollbar">
          <div className="flex items-center gap-5 sm:gap-7">
            <div
              className="hidden md:block h-4 w-[1.5px] bg-char/25 shrink-0"
              aria-hidden="true"
            />
            <nav className="flex items-center gap-5 sm:gap-7 text-xs sm:text-[13.5px] font-semibold text-navy">
              <a
                href="#included"
                className="hover:text-goldd transition-colors whitespace-nowrap"
              >
                {t("navWhatYouGet")}
              </a>
              <a
                href="#station"
                className="hover:text-goldd transition-colors whitespace-nowrap"
              >
                {t("navHowItWorks")}
              </a>
              <a
                href="#gifts"
                className="hover:text-goldd transition-colors whitespace-nowrap"
              >
                {t("navFreeGuides")}
              </a>
              <a
                href="#library"
                className="hover:text-goldd transition-colors whitespace-nowrap"
              >
                {t("navTheLibrary")}
              </a>
              <a
                href="#one-to-one-sessions"
                className="hover:text-goldd transition-colors whitespace-nowrap"
              >
                {t("navCoaching")}
              </a>
              <a
                href="#faq"
                className="hover:text-goldd transition-colors whitespace-nowrap"
              >
                {t("navQuestions")}
              </a>
            </nav>
          </div>

          <a
            href="#enrol"
            className="bg-[#D4AF37] hover:bg-[#C59F2B] text-[#122640] px-5 py-2 rounded-lg text-xs sm:text-sm font-bold tracking-wide shadow-sm hover:shadow-md transition-all shrink-0 whitespace-nowrap"
          >
            {t("navEnrol")}
          </a>
        </div>
      </div>
    </section>
  );
}
