"use client";

import Link from "next/link";
import { createPortal } from "react-dom";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  initCascInteractiveEngine,
  STATION_7_2_EXAM,
  extractExamQuestions,
  type RawAssessment,
} from "./cascExamEngine";
import "./cascEditorial.css";
import { sanitizeLessonHtml } from "./lessonSanitizer";
import { trackEvent } from "@/lib/analytics/events";
import EnrolOrContinue from "@/app/[locale]/(marketing)/pathways/_comp/casc_components/EnrolOrContinue";
import {
  useCurrentUser,
  useEnrolledCourses,
} from "@/app/[locale]/(marketing)/_apiCalls/academyQueries";

export type PreviewUnit = {
  title: string;
  assessments?: RawAssessment[];
  content_blocks: Array<{ sort_order: number; content: { html?: string } }>;
};
type Props = {
  locale: string;
  initialUnit?: PreviewUnit | null;
  courseData?: { price: number; currency: string } | null;
};

type PortalMounts = {
  hero: HTMLDivElement | null;
  modebar: HTMLDivElement | null;
  done: HTMLDivElement | null;
};

export default function PublicStationPreview({
  locale,
  initialUnit,
  courseData,
}: Props) {
  const [unit, setUnit] = useState<PreviewUnit | null>(initialUnit ?? null);
  const [error, setError] = useState(false);
  const [portalMounts, setPortalMounts] = useState<PortalMounts>({
    hero: null,
    modebar: null,
    done: null,
  });
  const containerRef = useRef<HTMLDivElement>(null);

  const { data: user } = useCurrentUser();
  const { data: fallbackEnrolledCourses } = useEnrolledCourses(
    Boolean(user && !user.enrolledCourses),
  );
  const enrolledCourses = user?.enrolledCourses ?? fallbackEnrolledCourses;
  const cascEnrolment = enrolledCourses?.find(
    (c) => c.slug === "casc-academy" && c.status === "active",
  );
  const continueSlug =
    cascEnrolment?.currentUnitSlug ?? cascEnrolment?.firstUnitSlug;

  useEffect(() => {
    trackEvent(
      "view_station_7_2_preview",
      {
        station_slug: "station-7-2",
        locale,
      },
      { dedupeKey: "view_station_7_2_preview" }
    );
  }, [locale]);

  useEffect(() => {
    if (initialUnit) return;
    fetch("/api/academy/casc-preview")
      .then(async (response) => {
        if (!response.ok) throw new Error("Preview unavailable");
        return response.json() as Promise<{ data: PreviewUnit }>;
      })
      .then(({ data }) => setUnit(data))
      .catch(() => setError(true));
  }, [initialUnit]);

  useEffect(() => {
    const root = containerRef.current;
    if (!root || !unit) return;

    let disposed = false;

    const heroHeaderWrap = root.querySelector<HTMLElement>("header .wrap");
    let heroMount: HTMLDivElement | null = null;
    if (heroHeaderWrap) {
      heroMount = document.createElement("div");
      heroMount.dataset.cascPortal = "hero";
      const lensEl = heroHeaderWrap.querySelector(".lens");
      if (lensEl && lensEl.parentElement === heroHeaderWrap) {
        lensEl.insertAdjacentElement("afterend", heroMount);
      } else {
        heroHeaderWrap.appendChild(heroMount);
      }
    }

    const modebarWrap = root.querySelector<HTMLElement>(
      ".modebar .wrap, .rail .wrap",
    );
    let modebarMount: HTMLDivElement | null = null;
    if (modebarWrap) {
      modebarMount = document.createElement("div");
      modebarMount.dataset.cascPortal = "modebar";
      modebarMount.style.marginInlineStart = "auto";
      modebarMount.style.flexShrink = "0";
      modebarWrap.appendChild(modebarMount);
    }

    const completionLink = root.querySelector<HTMLAnchorElement>(
      ".done a.btn, .done .mark, .done a[href]",
    );
    let doneMount: HTMLDivElement | null = null;
    let doneActionsRow: HTMLDivElement | null = null;
    const originalParent = completionLink?.parentNode ?? null;
    const originalNextSibling = completionLink?.nextSibling ?? null;
    const originalStyle = completionLink?.getAttribute("style") ?? null;

    if (completionLink) {
      completionLink.href = `/${locale}/pathways/casc-academy`;
      completionLink.textContent = "Continue to the CASC Academy";

      doneActionsRow = document.createElement("div");
      doneActionsRow.className =
        "mt-6 flex flex-wrap items-center justify-center gap-3";
      completionLink.parentNode?.insertBefore(doneActionsRow, completionLink);
      doneActionsRow.appendChild(completionLink);

      completionLink.style.marginTop = "0";
      completionLink.style.marginBottom = "0";
      completionLink.style.display = "inline-flex";
      completionLink.style.alignItems = "center";
      completionLink.style.justifyContent = "center";
      completionLink.style.minHeight = "48px";
      completionLink.style.padding = "0 24px";
      completionLink.style.borderRadius = "9999px";
      completionLink.style.border = "1.5px solid rgba(255, 255, 255, 0.35)";
      completionLink.style.background = "rgba(255, 255, 255, 0.08)";
      completionLink.style.color = "#ffffff";
      completionLink.style.fontWeight = "600";
      completionLink.style.fontSize = "14px";
      completionLink.style.textDecoration = "none";

      doneMount = document.createElement("div");
      doneMount.dataset.cascPortal = "done";
      doneActionsRow.appendChild(doneMount);
    }

    queueMicrotask(() => {
      if (!disposed) {
        setPortalMounts({
          hero: heroMount,
          modebar: modebarMount,
          done: doneMount,
        });
      }
    });

    const acts = { reveal: 0, quiz: 0, exam: 0, finish: 0 };
    const sections = Array.from(
      root.querySelectorAll<HTMLElement>("section[id]"),
    );
    const seenSections: Record<string, number> = {};
    sections.forEach((section) => {
      seenSections[section.id] = 0;
    });

    const updateProgress = () => {
      const sectionCount = Object.keys(seenSections).length || 1;
      const seenCount = Object.values(seenSections).reduce(
        (sum, value) => sum + value,
        0,
      );
      const sectionScore = (seenCount / sectionCount) * 30;
      const activityScore =
        (Math.min(acts.reveal, 10) / 10) * 25 +
        (Math.min(acts.quiz, 7) / 7) * 25 +
        (acts.exam ? 20 : 0);
      const percentage = Math.min(
        100,
        Math.round(sectionScore + activityScore),
      );
      const bar = root.querySelector<HTMLElement>("#bar");
      const label = root.querySelector<HTMLElement>("#pct");
      if (bar) bar.style.width = `${percentage}%`;
      if (label) label.textContent = `${percentage}%`;
    };

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && entry.target.id) {
            seenSections[entry.target.id] = 1;
            updateProgress();
          }
        });
      },
      { threshold: 0.25 },
    );
    sections.forEach((section) => observer.observe(section));

    // Shuffle options in learn mode questions if not already shuffled
    root
      .querySelectorAll<HTMLElement>("[data-q]")
      .forEach((question, index) => {
        question.dataset.qi = String(index);
        const options = Array.from(
          question.querySelectorAll<HTMLButtonElement>(".opt"),
        );
        const feedbackSlot = question.querySelector(".fbs");
        if (feedbackSlot && options.length > 1 && !question.dataset.shuffled) {
          question.dataset.shuffled = "1";
          for (let index = options.length - 1; index > 0; index -= 1) {
            const randomIndex = Math.floor(Math.random() * (index + 1));
            [options[index], options[randomIndex]] = [
              options[randomIndex],
              options[index],
            ];
          }
          options.forEach((option) =>
            question.insertBefore(option, feedbackSlot),
          );
        }
      });

    // Handle interactive reveals and player takes
    const handlePreviewClicks = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      const playerButton = target.closest<HTMLButtonElement>(
        ".toggle button[data-t]",
      );
      if (playerButton) {
        event.preventDefault();
        const player = playerButton.closest(".player");
        const take = playerButton.dataset.t;
        if (player && take) {
          player
            .querySelectorAll<HTMLButtonElement>(".toggle button")
            .forEach((button) => {
              button.classList.toggle("active", button === playerButton);
            });
          player.querySelectorAll<HTMLElement>(".script").forEach((script) => {
            script.style.display =
              script.id === `tk-${take}` || script.id === `d-${take}`
                ? "block"
                : "none";
          });
        }
        return;
      }

      const flag = target.closest<HTMLButtonElement>(".flagbtn");
      if (flag) {
        event.preventDefault();
        const line = flag.closest(".line");
        if (line) {
          const open = line.classList.toggle("revealed");
          flag.classList.toggle("open", open);
          if (open && !flag.dataset.counted) {
            flag.dataset.counted = "1";
            acts.reveal += 1;
            updateProgress();
          }
        }
        return;
      }

      const option = target.closest<HTMLButtonElement>(
        "[data-q] .opt, #learnPanel .q .opt, section .q .opt",
      );
      if (!option || option.disabled || option.closest("#examQs")) return;
      const question = option.closest<HTMLElement>(
        "[data-q], #learnPanel .q, section .q",
      );
      if (!question || question.dataset.done) return;
      event.preventDefault();

      const qi = question.dataset.qi || "0";
      const oi = option.dataset.oi || "0";
      const isCorrect = option.hasAttribute("data-ok");

      // Remove any prior feedback in this question
      question.querySelector(".fb")?.remove();
      const feedback = document.createElement("div");

      if (isCorrect) {
        question.dataset.done = "1";
        option.classList.add("correct");
        question
          .querySelectorAll<HTMLButtonElement>(".opt")
          .forEach((button) => {
            button.disabled = true;
          });
        feedback.className = "fb good";
        feedback.innerHTML =
          question.querySelector<HTMLTemplateElement>('template[data-fb="ok"]')
            ?.innerHTML ?? "<b>THE EXAMINER AGREES</b> Correct decision.";
        question.appendChild(feedback);
        acts.quiz += 1;
        updateProgress();
      } else {
        option.disabled = true;
        option.classList.add("wrong");
        const specificTemplate = question.querySelector<HTMLTemplateElement>(
          `template[data-fb="${qi}-${oi}"]`,
        );
        feedback.className = "fb bad";
        feedback.innerHTML =
          specificTemplate?.innerHTML ??
          "<b>THE EXAMINER’S VIEW</b> Not this one — try again.";
        question.appendChild(feedback);
      }
    };

    root.addEventListener("click", handlePreviewClicks);

    // Initialise full interactive Exam Engine + Practice Pack PDF generator
    const extractedQuestions = extractExamQuestions(unit.assessments);
    const questions =
      extractedQuestions.length > 0 ? extractedQuestions : STATION_7_2_EXAM;

    const cleanupExamEngine = initCascInteractiveEngine({
      root,
      questions,
      stationTitle: unit.title || "Station 7.2 · The Angry Father",
      onExamComplete: () => {
        acts.exam = 1;
        updateProgress();
      },
      onProgress: updateProgress,
    });

    updateProgress();

    return () => {
      disposed = true;
      heroMount?.remove();
      modebarMount?.remove();
      doneMount?.remove();
      if (doneActionsRow && completionLink && originalParent) {
        if (originalNextSibling && originalNextSibling.parentNode === originalParent) {
          originalParent.insertBefore(completionLink, originalNextSibling);
        } else {
          originalParent.appendChild(completionLink);
        }
        if (originalStyle !== null) {
          completionLink.setAttribute("style", originalStyle);
        } else {
          completionLink.removeAttribute("style");
        }
        doneActionsRow.remove();
      }
      observer.disconnect();
      root.removeEventListener("click", handlePreviewClicks);
      cleanupExamEngine();
    };
  }, [unit, locale]);
  const html =
    unit?.content_blocks
      .slice()
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((block) => block.content.html ?? "")
      .join("\n") ?? "";
  const markup = useMemo(
    () => ({ __html: sanitizeLessonHtml(html) }),
    [html],
  );
  return (
    <main className="casc-experience min-h-screen bg-white" dir="ltr" lang="en">
      {!unit && !error ? (
        <div className="wrap py-20">Loading Station 7.2…</div>
      ) : null}
      {error ? (
        <div className="wrap py-20">
          <h1>Station 7.2 is currently unavailable.</h1>
          <Link
            className="btn mt-6 inline-flex"
            href={`/${locale}/pathways/casc-academy#enrol`}
          >
            Back to the CASC Academy
          </Link>
        </div>
      ) : null}
      {unit ? (
        <div
          ref={containerRef}
          className="casc-content-mount"
          dangerouslySetInnerHTML={markup}
        />
      ) : null}

      {portalMounts.hero
        ? createPortal(
            <div className="mt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-[#D4AF37]/35 bg-[#142a49]/85 px-5 py-3.5">
              <div className="space-y-0.5">
                <div className="text-sm font-semibold text-white">
                  Want all 43 CASC stations &amp; timed Exam Mode?
                </div>
                <div className="text-xs text-[#d7dee8]">
                  Immediate access · 14-day refund policy
                </div>
              </div>
              <EnrolOrContinue
                locale={locale}
                cascEnrolment={cascEnrolment}
                continueSlug={continueSlug}
                courseData={courseData}
                placement="station_preview_hero"
                className="!min-h-11 !px-6 !rounded-full !bg-[#D4AF37] hover:!bg-[#C9A22F] !text-[#1A365D] font-bold text-sm shadow-md shadow-[#D4AF37]/20 inline-flex items-center justify-center whitespace-nowrap transition-transform hover:-translate-y-0.5 cursor-pointer"
              />
            </div>,
            portalMounts.hero,
          )
        : null}

      {portalMounts.modebar
        ? createPortal(
            <EnrolOrContinue
              locale={locale}
              label="Enrol Now"
              cascEnrolment={cascEnrolment}
              continueSlug={continueSlug}
              courseData={courseData}
              placement="station_preview_modebar"
              className="!min-h-9 !px-4 !py-1.5 !rounded-full !bg-[#D4AF37] hover:!bg-[#C9A22F] !text-[#1A365D] font-bold text-xs shadow-sm inline-flex items-center justify-center whitespace-nowrap transition-transform hover:-translate-y-0.5 cursor-pointer"
            />,
            portalMounts.modebar,
          )
        : null}

      {portalMounts.done
        ? createPortal(
            <EnrolOrContinue
              locale={locale}
              label="Enrol Now"
              cascEnrolment={cascEnrolment}
              continueSlug={continueSlug}
              courseData={courseData}
              placement="station_preview_done"
              className="!min-h-12 !px-7 !rounded-full !bg-[#D4AF37] hover:!bg-[#C9A22F] !text-[#1A365D] font-bold text-sm shadow-lg shadow-[#D4AF37]/25 inline-flex items-center justify-center whitespace-nowrap transition-transform hover:-translate-y-0.5 cursor-pointer"
            />,
            portalMounts.done,
          )
        : null}
    </main>
  );
}
