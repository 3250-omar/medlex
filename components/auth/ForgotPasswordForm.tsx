"use client";

import React, { useId } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useForgotPasswordFlow } from "./useForgotPasswordFlow";

export type ForgotPasswordVariant = "modal" | "page";

export interface ForgotPasswordFormProps {
  variant?: ForgotPasswordVariant;
  initialEmail?: string;
  initialPhone?: string;
  onBackToSignIn: () => void;
  onResetSuccess: (result: { email?: string; notice: string }) => void;
}

const VARIANTS: Record<
  ForgotPasswordVariant,
  {
    form: string;
    grid: string;
    fieldGroup: string;
    label: string;
    icon: string;
    iconSize: number;
    input: string;
    inputNormal: string;
    inputError: string;
    errorAlert: string;
    errorText: string;
    noticeCard: string;
    noticeIcon: string;
    noticeTitle: string;
    noticeBody: string;
    submitButton: string;
    eyeButton: string;
    footer: string;
    footerText: string;
    footerLink: string;
    secondaryLink: string;
  }
> = {
  modal: {
    form: "space-y-2.5",
    grid: "grid grid-cols-1 sm:grid-cols-2 gap-2.5",
    fieldGroup: "space-y-0.5",
    label: "block text-[11px] font-semibold text-[#1A365D]",
    icon: "pointer-events-none absolute top-1/2 -translate-y-1/2 start-3 text-[#7A828E]",
    iconSize: 14,
    input:
      "w-full h-9.5 rounded-lg border bg-white text-sm text-[#1A365D] placeholder:text-[#949BA3] focus:outline-none focus:ring-2 transition-all disabled:opacity-60",
    inputNormal:
      "border-[#E5DEC9] focus:border-[#D4AF37] focus:ring-[#D4AF37]/25",
    inputError: "border-rose-400 focus:ring-rose-200",
    errorAlert:
      "rounded-xl border border-rose-200 bg-rose-50/90 p-3 flex items-start gap-2 text-xs text-rose-800",
    errorText: "text-[11px] font-medium text-rose-600",
    noticeCard:
      "rounded-xl border border-[#E5DEC9] bg-[#FAF8F5] p-3 flex items-start gap-2.5 text-xs text-[#1A365D]",
    noticeIcon: "text-[#9B7629] shrink-0 mt-0.5",
    noticeTitle: "font-semibold text-[#1A365D]",
    noticeBody: "text-[11px] leading-relaxed text-[#5C636C]",
    submitButton:
      "w-full min-h-11 px-6 rounded-full font-bold text-sm sm:text-base bg-[#D4AF37] hover:bg-[#C9A22F] text-[#1A365D] shadow-md shadow-[#D4AF37]/20 hover:shadow-lg hover:shadow-[#D4AF37]/30 hover:-translate-y-0.5 active:translate-y-0 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-65 disabled:cursor-not-allowed disabled:hover:translate-y-0",
    eyeButton:
      "absolute top-1/2 -translate-y-1/2 end-2.5 p-1 text-[#7A828E] hover:text-[#1A365D] cursor-pointer",
    footer: "text-center text-xs text-[#5C636C]",
    footerText: "",
    footerLink:
      "font-semibold text-[#1A365D] underline underline-offset-2 hover:text-[#9B7629] cursor-pointer",
    secondaryLink:
      "inline-flex items-center gap-1 font-medium text-[#5C636C] hover:text-[#1A365D] cursor-pointer",
  },
  page: {
    form: "grid gap-5",
    grid: "grid gap-5",
    fieldGroup:
      "flex flex-col gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted",
    label: "",
    icon: "pointer-events-none absolute top-1/2 -translate-y-1/2 start-3.5 text-muted",
    iconSize: 16,
    input:
      "min-h-12 w-full rounded-xl border bg-surface-2/40 text-sm normal-case tracking-normal text-text outline-none transition-all duration-200 placeholder:text-muted/70 focus:bg-surface-2/70 focus:ring-2 disabled:opacity-60",
    inputNormal:
      "border-line hover:border-line/90 focus:border-signal focus:ring-signal/30",
    inputError:
      "border-destructive bg-destructive/5 text-destructive focus:border-destructive focus:ring-destructive/30",
    errorAlert:
      "flex items-start gap-3 rounded-2xl border border-destructive/40 bg-destructive/10 p-4 text-xs sm:text-sm text-destructive shadow-sm",
    errorText: "normal-case tracking-normal text-xs text-destructive mt-0.5",
    noticeCard:
      "rounded-2xl border border-line/70 bg-surface-2/35 p-4 text-xs text-text flex items-start gap-2.5",
    noticeIcon: "text-signal shrink-0 mt-0.5",
    noticeTitle: "font-semibold text-text",
    noticeBody: "mt-1 text-[11.5px] leading-relaxed text-muted",
    submitButton:
      "group relative mt-2 flex min-h-12 w-full items-center justify-center gap-2.5 rounded-xl bg-signal px-6 font-body text-sm font-semibold text-ink shadow-lg shadow-signal/20 transition-all duration-200 hover:bg-signal-light hover:shadow-xl hover:shadow-signal/25 active:bg-signal disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer",
    eyeButton:
      "absolute top-1/2 -translate-y-1/2 end-3 rounded-md p-2 text-muted transition-colors hover:text-signal cursor-pointer",
    footer:
      "flex flex-col items-start gap-2 border-t border-line/60 pt-4 text-xs text-muted sm:flex-row sm:items-center sm:justify-between",
    footerText: "",
    footerLink:
      "rounded-md font-semibold text-signal transition-colors hover:text-signal-light hover:underline cursor-pointer",
    secondaryLink:
      "inline-flex items-center gap-1 rounded-md font-medium text-muted hover:text-signal transition-colors cursor-pointer",
  },
};

export default function ForgotPasswordForm({
  variant = "modal",
  initialEmail = "",
  initialPhone = "",
  onBackToSignIn,
  onResetSuccess,
}: ForgotPasswordFormProps) {
  const isAr = useLocale() === "ar";
  const t = useTranslations("checkout");
  const authT = useTranslations("auth");
  const idPrefix = useId();
  const styles = VARIANTS[variant];

  const {
    recoveryStep,
    phone,
    setPhone,
    emailOrUsername,
    setEmailOrUsername,
    code,
    setCode,
    newPassword,
    setNewPassword,
    confirmPassword,
    setConfirmPassword,
    showPassword,
    setShowPassword,
    formError,
    setFormError,
    confirmPasswordError,
    setConfirmPasswordError,
    isSendingOtp,
    isResettingPassword,
    isSubmitting,
    handleSendOtp,
    handleResetPassword,
    goBackToRequest,
  } = useForgotPasswordFlow({
    initialEmail,
    initialPhone,
    onResetSuccess,
  });

  const padStart = variant === "modal" ? "ps-9" : "ps-10";
  const padEnd = variant === "modal" ? "pe-3" : "pe-3.5";
  const padEndToggle = variant === "modal" ? "pe-9" : "pe-10";

  return (
    <div className="space-y-3">
      {formError && (
        <div role="alert" className={styles.errorAlert}>
          <AlertCircle size={15} className="shrink-0 mt-0.5" />
          <span className="font-medium leading-relaxed">{formError}</span>
        </div>
      )}

      {recoveryStep === "request" ? (
        <form onSubmit={handleSendOtp} noValidate className={styles.form}>
          <div className={styles.grid}>
            {/* Registered Phone */}
            <div className={styles.fieldGroup}>
              <label
                htmlFor={`${idPrefix}-recovery-phone`}
                className={styles.label}
              >
                {authT("registeredPhone")}
              </label>
              <div className="relative">
                <Phone size={styles.iconSize} className={styles.icon} />
                <input
                  id={`${idPrefix}-recovery-phone`}
                  name="phone"
                  type="tel"
                  dir="ltr"
                  autoComplete="tel"
                  required
                  disabled={isSubmitting}
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    if (formError) setFormError(null);
                  }}
                  placeholder={t("phonePlaceholder")}
                  className={cn(
                    styles.input,
                    padStart,
                    padEnd,
                    styles.inputNormal,
                  )}
                />
              </div>
            </div>

            {/* Email or Username */}
            <div className={styles.fieldGroup}>
              <label
                htmlFor={`${idPrefix}-recovery-identifier`}
                className={styles.label}
              >
                {authT("accountIdentifier")}
              </label>
              <div className="relative">
                <Mail size={styles.iconSize} className={styles.icon} />
                <input
                  id={`${idPrefix}-recovery-identifier`}
                  name="emailOrUsername"
                  type="text"
                  dir="ltr"
                  autoComplete="username"
                  required
                  disabled={isSubmitting}
                  value={emailOrUsername}
                  onChange={(e) => {
                    setEmailOrUsername(e.target.value);
                    if (formError) setFormError(null);
                  }}
                  placeholder={t("accountIdentifierPlaceholder")}
                  className={cn(
                    styles.input,
                    padStart,
                    padEnd,
                    styles.inputNormal,
                  )}
                />
              </div>
            </div>
          </div>

          <div
            className={variant === "modal" ? "pt-0.5 space-y-2" : "space-y-4"}
          >
            <button
              type="submit"
              disabled={isSubmitting}
              className={styles.submitButton}
            >
              {isSendingOtp ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  <span>{t("sendingCode")}</span>
                </>
              ) : (
                <>
                  <Mail size={15} />
                  <span>{authT("sendOtpCode")}</span>
                  <ArrowRight size={16} className={isAr ? "rotate-180" : ""} />
                </>
              )}
            </button>

            <div className={styles.footer}>
              <span className={styles.footerText}>
                {t("rememberPassword")}{" "}
              </span>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={onBackToSignIn}
                className={styles.footerLink}
              >
                {authT("backToSignIn")}
              </button>
            </div>
          </div>
        </form>
      ) : (
        <form onSubmit={handleResetPassword} noValidate className={styles.form}>
          {/* OTP Sent Notice */}
          <div className={styles.noticeCard}>
            <Mail size={16} className={styles.noticeIcon} />
            <div className="space-y-0.5 min-w-0">
              <p className={styles.noticeTitle}>{t("otpSentTitle")}</p>
              <p className={styles.noticeBody}>{t("otpSentDesc")}</p>
            </div>
          </div>

          {/* Verification Code */}
          <div className={styles.fieldGroup}>
            <label
              htmlFor={`${idPrefix}-recovery-code`}
              className={styles.label}
            >
              {authT("verificationCode")}
            </label>
            <div className="relative">
              <ShieldCheck size={styles.iconSize} className={styles.icon} />
              <input
                id={`${idPrefix}-recovery-code`}
                name="code"
                type="text"
                inputMode="numeric"
                dir="ltr"
                autoComplete="one-time-code"
                required
                disabled={isSubmitting}
                value={code}
                onChange={(e) => {
                  setCode(e.target.value);
                  if (formError) setFormError(null);
                }}
                placeholder={authT("verificationCodePlaceholder")}
                className={cn(
                  styles.input,
                  padStart,
                  padEnd,
                  styles.inputNormal,
                )}
              />
            </div>
          </div>

          {/* New & Confirm Passwords */}
          <div className={styles.grid}>
            <div className={styles.fieldGroup}>
              <label
                htmlFor={`${idPrefix}-new-password`}
                className={styles.label}
              >
                {authT("newPassword")}
              </label>
              <div className="relative">
                <Lock size={styles.iconSize} className={styles.icon} />
                <input
                  id={`${idPrefix}-new-password`}
                  name="newPassword"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  disabled={isSubmitting}
                  value={newPassword}
                  onChange={(e) => {
                    setNewPassword(e.target.value);
                    if (formError) setFormError(null);
                    if (confirmPasswordError) setConfirmPasswordError(null);
                  }}
                  placeholder={t("passwordPlaceholder")}
                  className={cn(
                    styles.input,
                    padStart,
                    padEndToggle,
                    styles.inputNormal,
                  )}
                />
                <button
                  type="button"
                  tabIndex={-1}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword((prev) => !prev)}
                  className={styles.eyeButton}
                >
                  {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            <div className={styles.fieldGroup}>
              <label
                htmlFor={`${idPrefix}-confirm-password`}
                className={styles.label}
              >
                {authT("confirmPassword")}
              </label>
              <div className="relative">
                <Lock size={styles.iconSize} className={styles.icon} />
                <input
                  id={`${idPrefix}-confirm-password`}
                  name="confirmPassword"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  disabled={isSubmitting}
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    if (confirmPasswordError) setConfirmPasswordError(null);
                  }}
                  placeholder={t("passwordPlaceholder")}
                  className={cn(
                    styles.input,
                    padStart,
                    padEnd,
                    confirmPasswordError
                      ? styles.inputError
                      : styles.inputNormal,
                  )}
                />
              </div>
              {confirmPasswordError && (
                <p className={styles.errorText}>{confirmPasswordError}</p>
              )}
            </div>
          </div>

          <div
            className={variant === "modal" ? "pt-0.5 space-y-2" : "space-y-4"}
          >
            <button
              type="submit"
              disabled={isSubmitting}
              className={styles.submitButton}
            >
              {isResettingPassword ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  <span>{t("updatingPassword")}</span>
                </>
              ) : (
                <>
                  <span>{authT("resetSubmit")}</span>
                  <ArrowRight size={16} className={isAr ? "rotate-180" : ""} />
                </>
              )}
            </button>

            <div
              className={
                variant === "modal"
                  ? "flex flex-wrap items-center justify-between gap-2 text-xs text-[#5C636C]"
                  : styles.footer
              }
            >
              <button
                type="button"
                disabled={isSubmitting}
                onClick={goBackToRequest}
                className={styles.secondaryLink}
              >
                <ArrowLeft size={13} className={isAr ? "rotate-180" : ""} />
                <span>{authT("resendOtpCode")}</span>
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={onBackToSignIn}
                className={styles.footerLink}
              >
                {authT("backToSignIn")}
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
