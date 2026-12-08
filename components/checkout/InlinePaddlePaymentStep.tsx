"use client";

import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import type { PaddleEventData } from "@paddle/paddle-js";
import { AlertCircle, ArrowLeft, Loader2, Lock, RefreshCw } from "lucide-react";
import {
  closePaddleCheckout,
  openPaddleCheckout,
} from "@/lib/payments/paddle/client";

export interface InlinePaddlePaymentStepProps {
  transactionId: string;
  customerEmail?: string | null;
  itemName: string;
  fallbackPrice: string;
  locale: "en" | "ar";
  onBack: () => void;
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

export default function InlinePaddlePaymentStep({
  transactionId,
  customerEmail,
  itemName,
  fallbackPrice,
  locale,
  onBack,
  onCompleted,
  onRetryCheckout,
}: InlinePaddlePaymentStepProps) {
  const isAr = locale === "ar";
  const t = useTranslations("checkout");

  const rawId = useId();
  const frameTarget = useMemo(
    () => `paddle-inline-frame-${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`,
    [rawId],
  );

  const containerRef = useRef<HTMLDivElement | null>(null);
  const onCompletedRef = useRef(onCompleted);
  const paymentErrorMessageRef = useRef(t("paymentLoadError"));

  useEffect(() => {
    onCompletedRef.current = onCompleted;
  }, [onCompleted]);

  useEffect(() => {
    paymentErrorMessageRef.current = t("paymentLoadError");
  }, [t]);

  const [isFrameLoading, setIsFrameLoading] = useState(true);
  const [frameError, setFrameError] = useState<string | null>(null);
  const [totals, setTotals] = useState<OrderTotals | null>(null);

  useEffect(() => {
    let cancelled = false;
    const container = containerRef.current;
    container?.replaceChildren();

    const extractTotals = (event: PaddleEventData) => {
      const eventTotals = event.data?.totals;
      const currencyCode = event.data?.currency_code;
      if (!eventTotals || !currencyCode) return;

      setTotals({
        currencyCode,
        subtotal: eventTotals.subtotal,
        discount: eventTotals.discount,
        tax: eventTotals.tax,
        total: eventTotals.total,
      });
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
          setIsFrameLoading(false);
          setFrameError(null);
          extractTotals(event);
        } else if (event.name === "checkout.updated") {
          extractTotals(event);
        } else if (event.name === "checkout.completed") {
          closePaddleCheckout();
          onCompletedRef.current();
        } else if (
          event.name === "checkout.error" ||
          event.name === "checkout.failed"
        ) {
          setIsFrameLoading(false);
          setFrameError(paymentErrorMessageRef.current);
        }
      },
    }).catch(() => {
      if (cancelled) return;
      setIsFrameLoading(false);
      setFrameError(paymentErrorMessageRef.current);
    });

    return () => {
      cancelled = true;
      closePaddleCheckout();
      container?.replaceChildren();
    };
  }, [transactionId, frameTarget, locale, customerEmail]);

  const handleBackClick = () => {
    closePaddleCheckout();
    onBack();
  };

  const formattedTotal = totals
    ? formatCurrencyAmount(totals.total, totals.currencyCode, locale, fallbackPrice)
    : fallbackPrice;

  return (
    <div className="space-y-3.5">
      {/* Live Order Totals Bar (Paddle inline omits items & totals inside iframe) */}
      <div className="rounded-2xl border border-[#E5DEC9] bg-[#FAF8F5] p-3.5 sm:p-4 space-y-2 shadow-xs">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#9B7629]">
              {t("orderSummaryCompact")}
            </div>
            <div className="text-sm font-serif font-bold text-[#1A365D] truncate">
              {itemName}
            </div>
          </div>
          <div className="text-end shrink-0">
            <div className="text-lg sm:text-xl font-bold font-serif text-[#1A365D] tabular-nums">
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
      </div>

      {/* Inline Error Banner */}
      {frameError && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50/90 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-rose-800"
        >
          <div className="flex items-start gap-2">
            <AlertCircle size={15} className="text-rose-600 shrink-0 mt-0.5" />
            <span className="font-medium leading-relaxed">{frameError}</span>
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
      <div className="rounded-2xl border border-[#E5DEC9] bg-white overflow-hidden relative min-h-[420px]">
        {isFrameLoading && !frameError && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2.5 bg-white/95 px-4 text-center">
            <Loader2 size={24} className="animate-spin text-[#D4AF37]" />
            <span className="text-xs sm:text-sm font-medium text-[#5C636C]">
              {t("loadingPayment")}
            </span>
          </div>
        )}

        <div
          ref={containerRef}
          className={`${frameTarget} w-full min-h-[420px]`}
        />
      </div>

      {/* Footer Back + Security Note */}
      <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-2.5 pt-0.5">
        <button
          type="button"
          onClick={handleBackClick}
          className="inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-[#5C636C] hover:text-[#1A365D] transition-colors py-1.5 cursor-pointer self-start sm:self-auto"
        >
          <ArrowLeft size={14} className={isAr ? "rotate-180" : ""} />
          <span>{t("backToReview")}</span>
        </button>

        <div className="flex items-center gap-1.5 text-[11px] text-[#7A828E]">
          <Lock size={11} className="text-[#7A828E]/80 shrink-0" />
          <span>{t("paddleSecurity")}</span>
        </div>
      </div>
    </div>
  );
}
