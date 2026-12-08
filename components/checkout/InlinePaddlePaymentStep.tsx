"use client";

import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import type { PaddleEventData } from "@paddle/paddle-js";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Lock,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import {
  closePaddleCheckout,
  openPaddleCheckout,
} from "@/lib/payments/paddle/client";

export interface InlinePaddlePaymentStepProps {
  transactionId: string | null;
  isPreparing?: boolean;
  checkoutError?: string | null;
  customerEmail?: string | null;
  maskedEmailLabel?: string | null;
  itemName: string;
  fallbackPrice: string;
  locale: "en" | "ar";
  waiverSlot?: React.ReactNode;
  isLockedByWaiver?: boolean;
  onLockedClick?: () => void;
  onCompleted: () => void;
  onRetryCheckout: () => void;
}

type OrderTotals = {
  currencyCode: string;
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
};

function formatCurrencyAmount(
  amount: number,
  currencyCode: string,
  locale: "en" | "ar",
  fallback: string,
): string {
  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency: currencyCode,
    }).format(amount);
  } catch {
    return fallback;
  }
}

interface PaddleIframeMountProps {
  transactionId: string;
  locale: "en" | "ar";
  customerEmail?: string | null;
  onLoaded: (totals: OrderTotals | null) => void;
  onTotalsUpdated: (totals: OrderTotals) => void;
  onCompleted: () => void;
  onError: () => void;
}

function PaddleIframeMount({
  transactionId,
  locale,
  customerEmail,
  onLoaded,
  onTotalsUpdated,
  onCompleted,
  onError,
}: PaddleIframeMountProps) {
  const rawId = useId();
  const frameTarget = useMemo(
    () => `paddle-inline-frame-${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`,
    [rawId],
  );
  const containerRef = useRef<HTMLDivElement | null>(null);

  const callbacksRef = useRef({
    onLoaded,
    onTotalsUpdated,
    onCompleted,
    onError,
  });

  useEffect(() => {
    callbacksRef.current = {
      onLoaded,
      onTotalsUpdated,
      onCompleted,
      onError,
    };
  }, [onLoaded, onTotalsUpdated, onCompleted, onError]);

  useEffect(() => {
    let cancelled = false;
    const container = containerRef.current;
    container?.replaceChildren();

    const extractTotals = (event: PaddleEventData): OrderTotals | null => {
      const eventTotals = event.data?.totals;
      const currencyCode = event.data?.currency_code;
      if (!eventTotals || !currencyCode) return null;
      return {
        currencyCode,
        subtotal: eventTotals.subtotal,
        discount: eventTotals.discount,
        tax: eventTotals.tax,
        total: eventTotals.total,
      };
    };

    void openPaddleCheckout({
      transactionId,
      locale,
      displayMode: "inline",
      frameTarget,
      frameInitialHeight: 450,
      customerEmail,
      onEvent: (event) => {
        if (cancelled) return;

        if (event.name === "checkout.loaded") {
          callbacksRef.current.onLoaded(extractTotals(event));
        } else if (event.name === "checkout.updated") {
          const nextTotals = extractTotals(event);
          if (nextTotals) callbacksRef.current.onTotalsUpdated(nextTotals);
        } else if (event.name === "checkout.completed") {
          closePaddleCheckout();
          callbacksRef.current.onCompleted();
        } else if (
          event.name === "checkout.error" ||
          event.name === "checkout.failed"
        ) {
          callbacksRef.current.onError();
        }
      },
    }).catch(() => {
      if (cancelled) return;
      callbacksRef.current.onError();
    });

    return () => {
      cancelled = true;
      closePaddleCheckout();
      container?.replaceChildren();
    };
  }, [transactionId, frameTarget, locale, customerEmail]);

  return (
    <div
      ref={containerRef}
      className={`${frameTarget} w-full min-h-[420px]`}
    />
  );
}

export default function InlinePaddlePaymentStep({
  transactionId,
  isPreparing = false,
  checkoutError = null,
  customerEmail,
  maskedEmailLabel,
  itemName,
  fallbackPrice,
  locale,
  waiverSlot,
  isLockedByWaiver = false,
  onLockedClick,
  onCompleted,
  onRetryCheckout,
}: InlinePaddlePaymentStepProps) {
  const t = useTranslations("checkout");

  const [isFrameLoading, setIsFrameLoading] = useState(Boolean(transactionId));
  const [frameError, setFrameError] = useState<string | null>(null);
  const [totals, setTotals] = useState<OrderTotals | null>(null);

  // Sync loading/totals state when transactionId changes without cascading effects
  const [prevTxId, setPrevTxId] = useState<string | null>(transactionId);
  if (transactionId !== prevTxId) {
    setPrevTxId(transactionId);
    setIsFrameLoading(Boolean(transactionId));
    setFrameError(null);
    setTotals(null);
  }

  const activeError = checkoutError || frameError;
  const showLoader =
    (isPreparing || !transactionId || isFrameLoading) && !activeError;
  const showLockOverlay =
    !showLoader && !activeError && Boolean(transactionId) && isLockedByWaiver;

  const formattedTotal = totals
    ? formatCurrencyAmount(
        totals.total,
        totals.currencyCode,
        locale,
        fallbackPrice,
      )
    : fallbackPrice;

  return (
    <div className="space-y-3.5">
      {/* Compact Live Order Summary Card */}
      <div className="rounded-2xl border border-[#E5DEC9] bg-[#FAF8F5] p-3.5 sm:p-4 space-y-2 shadow-xs">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#9B7629]">
                {t("orderSummaryCompact")}
              </span>
              {maskedEmailLabel && (
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-[#F0FDF4] px-2.5 py-0.5 text-[10.5px] font-semibold text-emerald-900">
                  <CheckCircle2
                    size={11}
                    className="text-emerald-700 shrink-0"
                  />
                  <span>{maskedEmailLabel}</span>
                </span>
              )}
            </div>
            <div className="text-sm sm:text-[15px] font-serif font-bold text-[#1A365D] truncate">
              {itemName}
            </div>
          </div>

          <div className="text-end shrink-0">
            <div className="text-xl sm:text-2xl font-bold font-serif text-[#1A365D] tabular-nums">
              {formattedTotal}
            </div>
          </div>
        </div>

        {totals && (
          <div className="pt-2 border-t border-[#EAE4D8] space-y-1 text-xs text-[#5C636C]">
            <div className="flex items-center justify-between gap-2">
              <span>{t("subtotal")}</span>
              <span className="tabular-nums font-medium text-[#1A365D]">
                {formatCurrencyAmount(
                  totals.subtotal,
                  totals.currencyCode,
                  locale,
                  fallbackPrice,
                )}
              </span>
            </div>

            {totals.discount > 0 && (
              <div className="flex items-center justify-between gap-2 text-emerald-700">
                <span>{t("discount")}</span>
                <span className="tabular-nums font-medium">
                  -
                  {formatCurrencyAmount(
                    totals.discount,
                    totals.currencyCode,
                    locale,
                    "",
                  )}
                </span>
              </div>
            )}

            {totals.tax > 0 && (
              <div className="flex items-center justify-between gap-2">
                <span>{t("tax")}</span>
                <span className="tabular-nums font-medium text-[#1A365D]">
                  {formatCurrencyAmount(
                    totals.tax,
                    totals.currencyCode,
                    locale,
                    "",
                  )}
                </span>
              </div>
            )}

            <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#EAE4D8] text-xs font-bold text-[#1A365D]">
              <span>{t("totalDue")}</span>
              <span className="tabular-nums">{formattedTotal}</span>
            </div>
          </div>
        )}

        <div className="pt-2 border-t border-[#EAE4D8] flex items-center gap-1.5 text-[11px] font-medium text-emerald-800">
          <ShieldCheck size={13} className="text-emerald-700 shrink-0" />
          <span>{t("refundGuaranteeCompact")}</span>
        </div>
      </div>

      {/* Mandatory Waiver Checkbox Directly Above Payment Form */}
      {waiverSlot}

      {/* Unified Error Banner */}
      {activeError && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50/90 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-rose-800"
        >
          <div className="flex items-start gap-2">
            <AlertCircle size={15} className="text-rose-600 shrink-0 mt-0.5" />
            <span className="font-medium leading-relaxed">{activeError}</span>
          </div>
          <button
            type="button"
            onClick={onRetryCheckout}
            className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#1A365D] hover:bg-[#142a4a] text-white font-semibold px-4 py-2 text-xs transition-colors shrink-0 cursor-pointer"
          >
            <RefreshCw size={13} />
            <span>{t("retryPayment")}</span>
          </button>
        </div>
      )}

      {/* Paddle Inline Iframe Container */}
      <div className="rounded-2xl border border-[#E5DEC9] bg-white overflow-x-auto overflow-y-hidden relative min-h-[420px]">
        {showLoader && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2.5 bg-white/95 px-4 text-center">
            <Loader2 size={24} className="animate-spin text-[#D4AF37]" />
            <span className="text-xs sm:text-sm font-medium text-[#5C636C]">
              {t("loadingPayment")}
            </span>
          </div>
        )}

        {showLockOverlay && (
          <button
            type="button"
            onClick={onLockedClick}
            className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-2.5 bg-white/80 backdrop-blur-[2px] p-5 text-center cursor-pointer transition-colors hover:bg-white/75"
          >
            <div className="size-11 rounded-full bg-[#FAF8F5] border border-[#E5DEC9] flex items-center justify-center text-[#9B7629] shadow-xs">
              <Lock size={18} />
            </div>
            <span className="text-xs sm:text-sm font-semibold text-[#1A365D] max-w-xs leading-relaxed">
              {t("unlockPaymentHint")}
            </span>
          </button>
        )}

        {transactionId && !checkoutError && (
          <PaddleIframeMount
            key={transactionId}
            transactionId={transactionId}
            locale={locale}
            customerEmail={customerEmail}
            onLoaded={(loadedTotals) => {
              setIsFrameLoading(false);
              setFrameError(null);
              if (loadedTotals) setTotals(loadedTotals);
            }}
            onTotalsUpdated={(updatedTotals) => setTotals(updatedTotals)}
            onCompleted={onCompleted}
            onError={() => {
              setIsFrameLoading(false);
              setFrameError(t("paymentLoadError"));
            }}
          />
        )}
      </div>

      {/* Centered Security Footer */}
      <div className="flex items-center justify-center gap-1.5 text-[11px] text-[#7A828E] pt-0.5 text-center">
        <Lock size={11} className="text-[#7A828E]/80 shrink-0" />
        <span>{t("paddleSecurity")}</span>
      </div>
    </div>
  );
}
