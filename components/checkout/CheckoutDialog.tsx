"use client";

import React, { useState, useCallback, useMemo } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  ShieldCheck,
  CheckCircle2,
  Check,
  Lock,
  ArrowRight,
  Loader2,
  AlertCircle,
  HelpCircle,
  BookOpen,
} from "lucide-react";
import type { CurrentUser } from "@/app/[locale]/(marketing)/_apiCalls/academyQueries";
import { closePaddleCheckout } from "@/lib/payments/paddle/client";
import QuickAuthStep from "./QuickAuthStep";
import InlinePaddlePaymentStep from "./InlinePaddlePaymentStep";

export interface CheckoutConfirmationData {
  waiverAccepted: boolean;
  waiverText: string;
  acceptedAt: string;
}

export type ModalStep =
  | "auth"
  | "already_enrolled"
  | "confirm"
  | "payment"
  | "activating";

export interface CheckoutDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: string;
  subtitle?: string;
  itemName?: string;
  itemDescription?: string;
  price?: string;
  originalPrice?: string;
  priceBadge?: string;
  priceNote?: string;
  features?: readonly string[];
  /**
   * Whether to mandate the statutory 14-day cancellation waiver checkbox before payment.
   * Default: true.
   */
  requireCancellationWaiver?: boolean;
  /**
   * The legal waiver text required before immediate digital supply.
   */
  waiverText?: string;
  confirmLabel?: string;
  isProcessing?: boolean;
  onConfirm: (data: CheckoutConfirmationData) => Promise<void> | void;
  /**
   * Optional custom action render function to pass custom actions from outside.
   */
  customActions?: (state: {
    waiverAccepted: boolean;
    isProcessing: boolean;
    handleConfirm: () => void;
  }) => React.ReactNode;
  /**
   * Unified 3-step flow props.
   */
  isAuthenticated?: boolean;
  userEmail?: string | null;
  courseSlug?: string;
  checkoutError?: string | null;
  transactionId?: string | null;
  isActivating?: boolean;
  activationTimedOut?: boolean;
  onAuthenticated?: (user: CurrentUser | null, fallbackEmail: string) => void;
  onPaymentCompleted?: () => void;
  onRetryCheckout?: () => void;
  onResetSession?: () => void;
}

export const DEFAULT_CANCELLATION_WAIVER_TEXT =
  "I want immediate access and understand that I lose my statutory 14-day cancellation right, subject to MedLex's 14-day refund policy.";

export const DEFAULT_FEATURES: readonly string[] = [
  "Full access to 43 clinical stations across 8 exam domains",
  "Both Learn Mode with examiner thinking & timed 7-min Exam Mode",
  "Three-person Practice Packs (candidate, role-player & observer cards)",
  "Downloadable 12 Weeks to the CASC workbook (PDF)",
];

function maskEmail(email: string): string {
  const trimmed = email.trim();
  const atIndex = trimmed.indexOf("@");
  if (atIndex <= 0) return "***";
  const local = trimmed.slice(0, atIndex);
  const domain = trimmed.slice(atIndex + 1);
  const visible = local.slice(0, Math.min(2, local.length));
  return `${visible}***@${domain}`;
}

/* -------------------------------------------------------------------------- */
/*             EXTRACTED SUB-COMPONENTS (Outside the Render Loop)             */
/* -------------------------------------------------------------------------- */

interface StepperItem {
  key: "auth" | "confirm" | "payment";
  label: string;
}

interface CheckoutDialogHeaderProps {
  title: string;
  subtitle: string;
  stepperItems: StepperItem[];
  activeStep: ModalStep;
}

const CheckoutDialogHeader = React.memo(function CheckoutDialogHeader({
  title,
  subtitle,
  stepperItems,
  activeStep,
}: CheckoutDialogHeaderProps) {
  const t = useTranslations("checkout");
  const showStepper =
    activeStep === "auth" ||
    activeStep === "confirm" ||
    activeStep === "payment";
  const activeIdx = stepperItems.findIndex((item) => item.key === activeStep);

  return (
    <div className="py-4 px-6 sm:px-7 border-b border-[#EAE4D8] bg-[#FAF8F5] shrink-0 space-y-3">
      <DialogHeader className="gap-1 text-start pe-14 sm:pe-16">
        <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#9B7629] uppercase tracking-wider">
          <ShieldCheck size={14} className="text-[#9B7629]" />
          <span>{t("secureEnrolment")}</span>
        </div>
        <DialogTitle className="text-xl sm:text-2xl font-bold font-serif !text-[#1A365D] leading-snug">
          {title}
        </DialogTitle>
        <DialogDescription className="text-xs sm:text-[13px] font-sans !text-[#5C636C] leading-normal">
          {subtitle}
        </DialogDescription>
      </DialogHeader>

      {showStepper && stepperItems.length > 0 && (
        <nav aria-label="Checkout steps" className="pt-0.5">
          <ol className="flex items-center gap-2">
            {stepperItems.map((item, idx) => {
              const isCompleted = activeIdx > idx;
              const isCurrent = activeIdx === idx;
              return (
                <React.Fragment key={item.key}>
                  <li className="flex items-center gap-1.5 shrink-0">
                    <span
                      className={`size-5.5 rounded-full text-[11px] font-bold flex items-center justify-center transition-colors ${
                        isCompleted
                          ? "bg-emerald-600 text-white"
                          : isCurrent
                            ? "bg-[#1A365D] text-white ring-2 ring-[#D4AF37]/40"
                            : "bg-[#EAE4D8] text-[#7A828E]"
                      }`}
                    >
                      {isCompleted ? <Check size={12} /> : idx + 1}
                    </span>
                    <span
                      className={`text-xs font-semibold transition-colors ${
                        isCurrent
                          ? "text-[#1A365D]"
                          : isCompleted
                            ? "text-emerald-700"
                            : "text-[#8C939E]"
                      }`}
                    >
                      {item.label}
                    </span>
                  </li>
                  {idx < stepperItems.length - 1 && (
                    <li
                      aria-hidden="true"
                      className={`flex-1 h-0.5 rounded-full transition-colors ${
                        isCompleted ? "bg-emerald-500/60" : "bg-[#E5DEC9]"
                      }`}
                    />
                  )}
                </React.Fragment>
              );
            })}
          </ol>
        </nav>
      )}
    </div>
  );
});

interface CheckoutOrderSummaryCardProps {
  itemName: string;
  itemDescription: string;
  price: string;
  originalPrice?: string;
  priceBadge?: string;
  priceNote?: string;
  features?: readonly string[];
}

const CheckoutOrderSummaryCard = React.memo(function CheckoutOrderSummaryCard({
  itemName,
  itemDescription,
  price,
  originalPrice,
  priceBadge,
  priceNote,
  features,
}: CheckoutOrderSummaryCardProps) {
  return (
    <div className="rounded-2xl border border-[#E5DEC9] bg-[#FAF8F5] p-4 sm:p-4.5 space-y-3 shadow-xs">
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h4 className="font-serif font-bold text-base sm:text-[17px] !text-[#1A365D]">
              {itemName}
            </h4>
            {priceBadge && (
              <span className="text-[10px] uppercase font-bold tracking-wider px-2.5 py-0.5 rounded-full bg-white !text-[#1A365D] border border-[#E5DEC9] shadow-xs">
                {priceBadge}
              </span>
            )}
          </div>
          <p className="text-xs sm:text-[12.5px] text-[#5C636C] leading-relaxed">
            {itemDescription}
          </p>
        </div>

        <div className="text-end shrink-0">
          <div className="text-2xl sm:text-3xl font-bold !text-[#1A365D] font-serif tabular-nums">
            {price}
          </div>
          {originalPrice && (
            <div className="text-xs text-[#8C8577] line-through tabular-nums">
              {originalPrice}
            </div>
          )}
        </div>
      </div>

      {features && features.length > 0 && (
        <div className="pt-2.5 border-t border-[#EAE4D8] grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5">
          {features.map((feat, idx) => (
            <div
              key={idx}
              className="flex items-start gap-2 text-xs sm:text-[12px] text-[#313538] leading-tight"
            >
              <CheckCircle2
                size={14}
                className="text-[#9B7629] shrink-0 mt-0.5"
              />
              <span>{feat}</span>
            </div>
          ))}
        </div>
      )}

      {priceNote && (
        <div className="text-[11px] text-[#7A828E] pt-0.5">{priceNote}</div>
      )}
    </div>
  );
});

interface CheckoutRefundPolicyCardProps {
  isAr: boolean;
}

const CheckoutRefundPolicyCard = React.memo(function CheckoutRefundPolicyCard({
  isAr: _isAr,
}: CheckoutRefundPolicyCardProps) {
  const t = useTranslations("checkout");
  return (
    <div className="rounded-xl border border-emerald-200/90 bg-[#F0FDF4] p-3 sm:p-3.5 flex items-start gap-2.5 text-xs shadow-xs">
      <ShieldCheck size={18} className="text-emerald-700 shrink-0 mt-0.5" />
      <div className="space-y-0.5">
        <strong className="font-semibold block text-emerald-950 text-xs sm:text-[12.5px]">
          {t("refundGuaranteeTitle")}
        </strong>
        <span className="text-[11px] sm:text-[11.5px] leading-relaxed block text-emerald-900/90">
          {t("refundGuaranteeDesc")}
        </span>
      </div>
    </div>
  );
});

interface CheckoutWaiverSectionProps {
  waiverAccepted: boolean;
  hasAttemptedSubmit: boolean;
  isProcessing: boolean;
  waiverText: string;
  isAr: boolean;
  onToggle: (checked: boolean) => void;
}

const CheckoutWaiverSection = React.memo(function CheckoutWaiverSection({
  waiverAccepted,
  hasAttemptedSubmit,
  isProcessing,
  waiverText,
  isAr: _isAr,
  onToggle,
}: CheckoutWaiverSectionProps) {
  const t = useTranslations("checkout");
  return (
    <div className="space-y-1.5">
      <label
        htmlFor="checkout-cancellation-waiver"
        className={`flex items-start gap-3 p-3.5 sm:p-4 rounded-xl border transition-all cursor-pointer select-none ${
          waiverAccepted
            ? "border-[#D4AF37] bg-[#FEFDF9] ring-2 ring-[#D4AF37]/25 shadow-xs"
            : hasAttemptedSubmit
              ? "border-rose-400 bg-rose-50/90 ring-2 ring-rose-300/60 shadow-xs"
              : "border-[#E5DEC9] bg-[#FAF8F5] hover:border-[#D4AF37]/70 hover:bg-[#FFFDF7]"
        }`}
      >
        <input
          type="checkbox"
          id="checkout-cancellation-waiver"
          required
          aria-required="true"
          checked={waiverAccepted}
          onChange={(e) => onToggle(e.target.checked)}
          disabled={isProcessing}
          className="mt-1 size-4.5 rounded border-[#C5A059] text-[#1A365D] focus:ring-[#D4AF37]/40 accent-[#D4AF37] cursor-pointer shrink-0"
        />
        <div className="space-y-1 min-w-0 flex-1">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-rose-600 font-extrabold leading-none text-xs">
              *
            </span>

            <span className="text-[11px] font-semibold text-[#8A6D2B]">
              {t("mandatoryAgreement")}
            </span>
          </div>

          <span className="text-xs sm:text-[12.5px] leading-relaxed text-[#1A365D] font-medium block">
            {waiverText}
          </span>
          <span className="text-[11px] text-[#7A828E] block flex items-center gap-1 pt-0.5">
            <HelpCircle size={11} className="inline shrink-0 text-[#8C939E]" />
            <span>{t("regulatoryRequirement")}</span>
          </span>
        </div>
      </label>

      {hasAttemptedSubmit && !waiverAccepted && (
        <div className="flex items-center gap-1.5 text-xs text-rose-600 px-1 font-medium animate-in fade-in">
          <AlertCircle size={13} className="shrink-0" />
          <span>{t("mustAcceptWaiver")}</span>
        </div>
      )}
    </div>
  );
});

interface CheckoutActionButtonsProps {
  canProceed: boolean;
  isProcessing: boolean;
  confirmLabel: string;
  isAr: boolean;
  onConfirm: () => void;
  waiverAccepted: boolean;
  customActions?: (state: {
    waiverAccepted: boolean;
    isProcessing: boolean;
    handleConfirm: () => void;
  }) => React.ReactNode;
}

const CheckoutActionButtons = React.memo(function CheckoutActionButtons({
  canProceed,
  isProcessing,
  confirmLabel,
  isAr,
  onConfirm,
  waiverAccepted,
  customActions,
}: CheckoutActionButtonsProps) {
  const t = useTranslations("checkout");

  if (customActions) {
    return (
      <>
        {customActions({
          waiverAccepted,
          isProcessing,
          handleConfirm: onConfirm,
        })}
      </>
    );
  }

  return (
    <div className="space-y-2.5 pt-1">
      <button
        type="button"
        onClick={onConfirm}
        disabled={!canProceed || isProcessing}
        className={`w-full min-h-12 px-6 rounded-full font-bold text-sm sm:text-base transition-all flex items-center justify-center gap-2 cursor-pointer ${
          canProceed && !isProcessing
            ? "bg-[#D4AF37] hover:bg-[#C9A22F] text-[#1A365D] shadow-md shadow-[#D4AF37]/20 hover:shadow-lg hover:shadow-[#D4AF37]/30 hover:-translate-y-0.5 active:translate-y-0"
            : "bg-[#EBE6DC] text-[#9A9385] border border-[#DCD5C5] cursor-not-allowed shadow-none"
        }`}
      >
        {isProcessing ? (
          <>
            <Loader2 size={18} className="animate-spin text-current" />
            <span>{t("processing")}</span>
          </>
        ) : (
          <>
            <Lock size={15} />
            <span>{confirmLabel}</span>
            <ArrowRight size={16} className={isAr ? "rotate-180" : ""} />
          </>
        )}
      </button>

      <div className="flex items-center justify-center gap-1.5 text-[11px] text-[#7A828E] text-center">
        <Lock size={11} className="text-[#7A828E]/80" />
        <span>{t("paddleSecurity")}</span>
      </div>
    </div>
  );
});

/* -------------------------------------------------------------------------- */
/*                       MAIN CHECKOUT DIALOG COMPONENT                       */
/* -------------------------------------------------------------------------- */

export default function CheckoutDialog({
  open,
  onOpenChange,
  title,
  subtitle,
  itemName,
  itemDescription,
  price = "£147",
  originalPrice = "£297",
  priceBadge,
  priceNote,
  features,
  requireCancellationWaiver = true,
  waiverText,
  confirmLabel,
  isProcessing = false,
  onConfirm,
  customActions,
  isAuthenticated = true,
  userEmail = null,
  courseSlug = "casc-academy",
  checkoutError = null,
  transactionId = null,
  isActivating = false,
  activationTimedOut = false,
  onAuthenticated,
  onPaymentCompleted,
  onRetryCheckout,
  onResetSession,
}: CheckoutDialogProps) {
  const locale = useLocale();
  const isAr = locale === "ar";
  const resolvedLocale: "en" | "ar" = isAr ? "ar" : "en";
  const t = useTranslations("checkout");

  const resolvedItemName = itemName || t("defaultItemName");
  const resolvedItemDescription =
    itemDescription || t("defaultItemDescription");
  const resolvedPriceBadge =
    priceBadge !== undefined ? priceBadge : t("defaultPriceBadge");
  const resolvedPriceNote =
    priceNote !== undefined ? priceNote : t("defaultPriceNote");
  const resolvedWaiverText = waiverText || t("defaultWaiverText");
  const resolvedFeatures = useMemo(() => {
    if (features) return features;
    try {
      const defaultFeats = t.raw("defaultFeatures") as string[];
      if (Array.isArray(defaultFeats) && defaultFeats.length > 0) {
        return defaultFeats;
      }
    } catch {
      // fallback
    }
    return DEFAULT_FEATURES;
  }, [features, t]);

  // Multi-step modal state
  const [startedAsGuest, setStartedAsGuest] = useState(!isAuthenticated);
  const [step, setStep] = useState<ModalStep>(
    isAuthenticated ? "confirm" : "auth",
  );
  const [authMode, setAuthMode] = useState<"register" | "sign-in">("register");
  const [alreadyEnrolledContinueSlug, setAlreadyEnrolledContinueSlug] =
    useState<string | null>(null);

  // Checkbox MUST NOT be checked by default. User must check it explicitly.
  const [waiverAccepted, setWaiverAccepted] = useState(false);
  const [hasAttemptedSubmit, setHasAttemptedSubmit] = useState(false);

  // Reset modal session state each time dialog opens without cascading effect renders
  const [prevOpen, setPrevOpen] = useState(open);
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) {
      const guest = !isAuthenticated;
      setStartedAsGuest(guest);
      setStep(guest ? "auth" : "confirm");
      setAuthMode("register");
      setAlreadyEnrolledContinueSlug(null);
      setWaiverAccepted(false);
      setHasAttemptedSubmit(false);
    }
  }

  // Advance to inline payment step once a transactionId is created
  const normalizedTxId = transactionId ?? null;
  const [prevTransactionId, setPrevTransactionId] = useState<string | null>(
    normalizedTxId,
  );
  if (normalizedTxId !== prevTransactionId) {
    setPrevTransactionId(normalizedTxId);
    if (open && normalizedTxId && step === "confirm") {
      setStep("payment");
    }
  }

  // Sync external activating state when triggered
  const [prevIsActivating, setPrevIsActivating] = useState(isActivating);
  if (isActivating !== prevIsActivating) {
    setPrevIsActivating(isActivating);
    if (open && isActivating && step === "payment") {
      setStep("activating");
    }
  }

  const canProceed = !requireCancellationWaiver || waiverAccepted;

  const handleToggleWaiver = useCallback((checked: boolean) => {
    setWaiverAccepted(checked);
    if (checked) {
      setHasAttemptedSubmit(false);
    }
  }, []);

  const handleStepAuthSuccess = useCallback(
    (freshUser: CurrentUser | null, fallbackEmail: string) => {
      onAuthenticated?.(freshUser, fallbackEmail);

      const existing = freshUser?.enrolledCourses?.find(
        (c) => c.slug === courseSlug && c.status === "active",
      );
      if (existing) {
        setAlreadyEnrolledContinueSlug(
          existing.currentUnitSlug ?? existing.firstUnitSlug ?? null,
        );
        setStep("already_enrolled");
        return;
      }

      setStep("confirm");
    },
    [courseSlug, onAuthenticated],
  );

  const handleConfirm = useCallback(async () => {
    if (!canProceed) {
      setHasAttemptedSubmit(true);
      return;
    }

    if (normalizedTxId) {
      setStep("payment");
      await onConfirm({
        waiverAccepted,
        waiverText: resolvedWaiverText,
        acceptedAt: new Date().toISOString(),
      });
      return;
    }

    await onConfirm({
      waiverAccepted,
      waiverText: resolvedWaiverText,
      acceptedAt: new Date().toISOString(),
    });
  }, [
    canProceed,
    normalizedTxId,
    onConfirm,
    waiverAccepted,
    resolvedWaiverText,
  ]);

  const handleInlinePaymentCompleted = useCallback(() => {
    setStep("activating");
    onPaymentCompleted?.();
  }, [onPaymentCompleted]);

  const handleBackToConfirm = useCallback(() => {
    closePaddleCheckout();
    setStep("confirm");
  }, []);

  const handleRetryInlineCheckout = useCallback(() => {
    closePaddleCheckout();
    setStep("confirm");
    onRetryCheckout?.();
  }, [onRetryCheckout]);

  const isLocked =
    isProcessing || (step === "activating" && !activationTimedOut);

  const handleDialogOpenChange = useCallback(
    (nextOpen: boolean) => {
      if (!nextOpen && isLocked) {
        return;
      }
      if (!nextOpen) {
        closePaddleCheckout();
        onResetSession?.();
      }
      onOpenChange(nextOpen);
    },
    [isLocked, onOpenChange, onResetSession],
  );

  const stepperItems = useMemo<StepperItem[]>(() => {
    const base: StepperItem[] = [
      { key: "confirm", label: t("steps.confirm") },
      { key: "payment", label: t("steps.payment") },
    ];
    if (startedAsGuest) {
      return [{ key: "auth", label: t("steps.account") }, ...base];
    }
    return base;
  }, [startedAsGuest, t]);

  const { headerTitle, headerSubtitle } = useMemo(() => {
    if (step === "auth") {
      return authMode === "register"
        ? { headerTitle: t("authTitle"), headerSubtitle: t("authSubtitle") }
        : {
            headerTitle: t("signInTitle"),
            headerSubtitle: t("signInSubtitle"),
          };
    }
    if (step === "payment") {
      return {
        headerTitle: t("paymentTitle"),
        headerSubtitle: t("paymentSubtitle"),
      };
    }
    if (step === "already_enrolled") {
      return {
        headerTitle: t("alreadyEnrolledTitle"),
        headerSubtitle: t("alreadyEnrolledDesc"),
      };
    }
    if (step === "activating") {
      return activationTimedOut
        ? {
            headerTitle: t("activatingPendingTitle"),
            headerSubtitle: t("activatingPendingDesc"),
          }
        : {
            headerTitle: t("activatingTitle"),
            headerSubtitle: t("activatingDesc"),
          };
    }
    return {
      headerTitle: title || t("reviewTitle"),
      headerSubtitle: subtitle || t("reviewSubtitle"),
    };
  }, [activationTimedOut, authMode, step, subtitle, t, title]);

  const resolvedConfirmLabel = useMemo(
    () => confirmLabel || t("enrolAndPay", { price }),
    [confirmLabel, t, price],
  );

  const academyHref = alreadyEnrolledContinueSlug
    ? `/${locale}/academy/courses/${courseSlug}/learn/${alreadyEnrolledContinueSlug}`
    : `/${locale}/academy/courses/${courseSlug}`;

  return (
    <Dialog open={open} onOpenChange={handleDialogOpenChange}>
      <DialogContent
        dir={isAr ? "rtl" : "ltr"}
        showCloseButton={!isLocked}
        className={`!w-[94vw] ${
          step === "payment"
            ? "!max-w-[680px] sm:!max-w-[680px] md:!max-w-[700px]"
            : "!max-w-[620px] sm:!max-w-[620px] md:!max-w-[640px]"
        } !max-h-[92vh] !p-0 overflow-hidden flex flex-col !border !border-[#E5DEC9] !bg-white !text-[#23303F] shadow-2xl !rounded-3xl !ring-0 ${
          isAr
            ? "[&_[data-slot=dialog-close]]:!top-4 [&_[data-slot=dialog-close]]:!left-4 [&_[data-slot=dialog-close]]:!right-auto"
            : "[&_[data-slot=dialog-close]]:!top-4 [&_[data-slot=dialog-close]]:!right-4 [&_[data-slot=dialog-close]]:!left-auto"
        } [&_[data-slot=dialog-close]]:size-8.5 [&_[data-slot=dialog-close]]:rounded-full [&_[data-slot=dialog-close]]:bg-white/80 [&_[data-slot=dialog-close]]:border [&_[data-slot=dialog-close]]:border-[#E5DEC9]/80 [&_[data-slot=dialog-close]]:text-[#5C636C] hover:[&_[data-slot=dialog-close]]:text-[#1A365D] hover:[&_[data-slot=dialog-close]]:!bg-[#F4EFE6] transition-all`}
      >
        {/* Memoized Header + Stepper */}
        <CheckoutDialogHeader
          title={headerTitle}
          subtitle={headerSubtitle}
          stepperItems={stepperItems}
          activeStep={step}
        />

        {/* Scrollable body content */}
        <div className="p-5 sm:p-6 space-y-3.5 overflow-y-auto max-h-[calc(92vh-120px)] bg-white no-scrollbar">
          {step === "auth" && (
            <QuickAuthStep
              mode={authMode}
              onModeChange={setAuthMode}
              onAuthenticated={handleStepAuthSuccess}
            />
          )}

          {step === "already_enrolled" && (
            <div className="py-4 text-center space-y-4">
              <div className="mx-auto size-14 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700">
                <CheckCircle2 size={28} />
              </div>
              <div className="space-y-1.5 max-w-md mx-auto">
                <h4 className="font-serif text-lg font-bold text-[#1A365D]">
                  {t("alreadyEnrolledTitle")}
                </h4>
                <p className="text-xs sm:text-sm text-[#5C636C] leading-relaxed">
                  {t("alreadyEnrolledDesc")}
                </p>
              </div>
              <Link
                href={academyHref}
                onClick={() => handleDialogOpenChange(false)}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-12 px-7 rounded-full bg-[#D4AF37] hover:bg-[#C9A22F] text-[#1A365D] font-bold text-sm shadow-md shadow-[#D4AF37]/20 transition-all"
              >
                <BookOpen size={16} />
                <span>{t("goToCourse")}</span>
                <ArrowRight size={16} className={isAr ? "rotate-180" : ""} />
              </Link>
            </div>
          )}

          {step === "confirm" && (
            <>
              {userEmail && (
                <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-[#F0FDF4] px-3 py-1 text-[11px] font-semibold text-emerald-900">
                  <CheckCircle2
                    size={13}
                    className="text-emerald-700 shrink-0"
                  />
                  <span>
                    {t("signedInAs", { email: maskEmail(userEmail) })}
                  </span>
                </div>
              )}

              {/* Memoized Order Summary Card */}
              <CheckoutOrderSummaryCard
                itemName={resolvedItemName}
                itemDescription={resolvedItemDescription}
                price={price}
                originalPrice={originalPrice}
                priceBadge={resolvedPriceBadge}
                priceNote={resolvedPriceNote}
                features={resolvedFeatures}
              />

              {/* Memoized 14-Day Refund Guarantee Callout */}
              <CheckoutRefundPolicyCard isAr={isAr} />

              {/* Memoized Statutory Cancellation Waiver Checkbox */}
              {requireCancellationWaiver && (
                <CheckoutWaiverSection
                  waiverAccepted={waiverAccepted}
                  hasAttemptedSubmit={hasAttemptedSubmit}
                  isProcessing={isProcessing}
                  waiverText={resolvedWaiverText}
                  isAr={isAr}
                  onToggle={handleToggleWaiver}
                />
              )}

              {/* Checkout preparation error */}
              {checkoutError && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-200 bg-rose-50/90 p-3 flex items-start gap-2 text-xs text-rose-800"
                >
                  <AlertCircle
                    size={15}
                    className="text-rose-600 shrink-0 mt-0.5"
                  />
                  <span className="font-medium leading-relaxed">
                    {checkoutError}
                  </span>
                </div>
              )}

              {/* Memoized Action buttons */}
              <CheckoutActionButtons
                canProceed={canProceed}
                isProcessing={isProcessing}
                confirmLabel={resolvedConfirmLabel}
                isAr={isAr}
                onConfirm={handleConfirm}
                waiverAccepted={waiverAccepted}
                customActions={customActions}
              />
            </>
          )}

          {step === "payment" && normalizedTxId && (
            <InlinePaddlePaymentStep
              key={normalizedTxId}
              transactionId={normalizedTxId}
              customerEmail={userEmail}
              itemName={resolvedItemName}
              fallbackPrice={price}
              locale={resolvedLocale}
              onBack={handleBackToConfirm}
              onCompleted={handleInlinePaymentCompleted}
              onRetryCheckout={handleRetryInlineCheckout}
            />
          )}

          {step === "activating" && (
            <div className="py-8 text-center space-y-4">
              {activationTimedOut ? (
                <>
                  <div className="mx-auto size-14 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700">
                    <CheckCircle2 size={28} />
                  </div>
                  <div className="space-y-1.5 max-w-md mx-auto">
                    <h4 className="font-serif text-lg font-bold text-[#1A365D]">
                      {t("activatingPendingTitle")}
                    </h4>
                    <p className="text-xs sm:text-sm text-[#5C636C] leading-relaxed">
                      {t("activatingPendingDesc")}
                    </p>
                  </div>
                  <Link
                    href={`/${locale}/academy/courses/${courseSlug}`}
                    onClick={() => handleDialogOpenChange(false)}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-12 px-7 rounded-full bg-[#D4AF37] hover:bg-[#C9A22F] text-[#1A365D] font-bold text-sm shadow-md shadow-[#D4AF37]/20 transition-all"
                  >
                    <BookOpen size={16} />
                    <span>{t("openAcademyNow")}</span>
                    <ArrowRight
                      size={16}
                      className={isAr ? "rotate-180" : ""}
                    />
                  </Link>
                </>
              ) : (
                <>
                  <div className="mx-auto size-14 rounded-full bg-[#FAF8F5] border border-[#E5DEC9] flex items-center justify-center text-[#D4AF37]">
                    <Loader2 size={28} className="animate-spin" />
                  </div>
                  <div className="space-y-1.5 max-w-md mx-auto">
                    <h4 className="font-serif text-lg font-bold text-[#1A365D]">
                      {t("activatingTitle")}
                    </h4>
                    <p className="text-xs sm:text-sm text-[#5C636C] leading-relaxed">
                      {t("activatingDesc")}
                    </p>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
