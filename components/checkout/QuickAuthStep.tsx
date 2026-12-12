"use client";

import React, { useId, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  Phone,
  User,
} from "lucide-react";
import type { CurrentUser } from "@/app/[locale]/(marketing)/_apiCalls/academyQueries";
import { useCredentialsAuth } from "@/components/auth/useCredentialsAuth";
import ForgotPasswordForm from "@/components/auth/ForgotPasswordForm";

export type QuickAuthMode = "register" | "sign-in" | "forgot-password";

export interface QuickAuthStepProps {
  mode: QuickAuthMode;
  onModeChange: (mode: QuickAuthMode) => void;
  onAuthenticated: (user: CurrentUser | null, fallbackEmail: string) => void;
}

export default function QuickAuthStep({
  mode,
  onModeChange,
  onAuthenticated,
}: QuickAuthStepProps) {
  const isAr = useLocale() === "ar";
  const t = useTranslations("checkout");
  const idPrefix = useId();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [successNotice, setSuccessNotice] = useState<string | null>(null);

  const {
    formError,
    confirmationNotice,
    fieldErrors,
    isSubmitting,
    clearFieldError,
    resetErrors,
    submitSignIn,
    submitSignUp,
  } = useCredentialsAuth({
    fetchFreshUser: true,
    onAuthenticated: ({ user, email: authedEmail }) => {
      onAuthenticated(user, authedEmail);
    },
  });

  const handleModeSwitch = (nextMode: QuickAuthMode) => {
    if (isSubmitting || nextMode === mode) return;
    resetErrors();
    if (nextMode !== "sign-in") {
      setSuccessNotice(null);
    }
    onModeChange(nextMode);
  };

  const handleRegisterSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSuccessNotice(null);
    submitSignUp({ fullName, email, phone, password });
  };

  const handleSignInSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSuccessNotice(null);
    submitSignIn({ email, password });
  };

  const showExistingAccountHint =
    mode === "register" &&
    Boolean(formError && /already|registered|exists/i.test(formError));

  const inputBaseClass =
    "w-full h-9.5 rounded-lg border bg-white text-sm text-[#1A365D] placeholder:text-[#949BA3] focus:outline-none focus:ring-2 transition-all disabled:opacity-60";

  return (
    <div className="space-y-3">
      {/* Success Notice (e.g. after password reset) */}
      {successNotice && (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-[#F0FDF4] p-3 flex items-start gap-2.5 text-xs text-emerald-900"
        >
          <CheckCircle2
            size={16}
            className="text-emerald-700 shrink-0 mt-0.5"
          />
          <span className="font-medium leading-relaxed">{successNotice}</span>
        </div>
      )}

      {/* Confirmation Required Notice (defensive fallback) */}
      {confirmationNotice && mode !== "forgot-password" && (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-[#F0FDF4] p-3.5 flex items-start gap-2.5 text-xs text-emerald-900"
        >
          <CheckCircle2
            size={16}
            className="text-emerald-700 shrink-0 mt-0.5"
          />
          <span>{confirmationNotice}</span>
        </div>
      )}

      {/* Form Error Alert (for register / sign-in; ForgotPasswordForm renders its own) */}
      {formError && mode !== "forgot-password" && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50/90 p-3.5 space-y-2 text-xs text-rose-800"
        >
          <div className="flex items-start gap-2">
            <AlertCircle size={15} className="text-rose-600 shrink-0 mt-0.5" />
            <span className="font-medium leading-relaxed">{formError}</span>
          </div>
          {showExistingAccountHint && (
            <button
              type="button"
              onClick={() => handleModeSwitch("sign-in")}
              className="text-xs font-bold text-[#1A365D] underline underline-offset-2 hover:text-[#9B7629] cursor-pointer"
            >
              {t("existingAccountHint")}
            </button>
          )}
        </div>
      )}

      {mode === "register" ? (
        <form onSubmit={handleRegisterSubmit} noValidate className="space-y-2.5">
          {/* Compact 2x2 Grid: Full Name, Email, Phone, Password */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {/* Full Name */}
            <div className="space-y-0.5">
              <label
                htmlFor={`${idPrefix}-fullname`}
                className="block text-[11px] font-semibold text-[#1A365D]"
              >
                {t("fullNameLabel")}
              </label>
              <div className="relative">
                <User
                  size={14}
                  className="pointer-events-none absolute top-1/2 -translate-y-1/2 start-3 text-[#7A828E]"
                />
                <input
                  id={`${idPrefix}-fullname`}
                  name="fullName"
                  type="text"
                  autoComplete="name"
                  required
                  disabled={isSubmitting}
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    clearFieldError("fullName");
                  }}
                  placeholder={t("fullNamePlaceholder")}
                  className={`${inputBaseClass} ps-9 pe-3 ${
                    fieldErrors.fullName
                      ? "border-rose-400 focus:ring-rose-200"
                      : "border-[#E5DEC9] focus:border-[#D4AF37] focus:ring-[#D4AF37]/25"
                  }`}
                />
              </div>
              {fieldErrors.fullName && (
                <p className="text-[11px] font-medium text-rose-600">
                  {fieldErrors.fullName}
                </p>
              )}
            </div>

            {/* Email */}
            <div className="space-y-0.5">
              <label
                htmlFor={`${idPrefix}-email`}
                className="block text-[11px] font-semibold text-[#1A365D]"
              >
                {t("emailLabel")}
              </label>
              <div className="relative">
                <Mail
                  size={14}
                  className="pointer-events-none absolute top-1/2 -translate-y-1/2 start-3 text-[#7A828E]"
                />
                <input
                  id={`${idPrefix}-email`}
                  name="email"
                  type="email"
                  dir="ltr"
                  autoComplete="email"
                  required
                  disabled={isSubmitting}
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    clearFieldError("email");
                  }}
                  placeholder={t("emailPlaceholder")}
                  className={`${inputBaseClass} ps-9 pe-3 ${
                    fieldErrors.email
                      ? "border-rose-400 focus:ring-rose-200"
                      : "border-[#E5DEC9] focus:border-[#D4AF37] focus:ring-[#D4AF37]/25"
                  }`}
                />
              </div>
              {fieldErrors.email && (
                <p className="text-[11px] font-medium text-rose-600">
                  {fieldErrors.email}
                </p>
              )}
            </div>

            {/* Phone */}
            <div className="space-y-0.5">
              <label
                htmlFor={`${idPrefix}-phone`}
                className="block text-[11px] font-semibold text-[#1A365D]"
              >
                {t("phoneLabel")}
              </label>
              <div className="relative">
                <Phone
                  size={14}
                  className="pointer-events-none absolute top-1/2 -translate-y-1/2 start-3 text-[#7A828E]"
                />
                <input
                  id={`${idPrefix}-phone`}
                  name="phone"
                  type="tel"
                  dir="ltr"
                  autoComplete="tel"
                  required
                  disabled={isSubmitting}
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    clearFieldError("phone");
                  }}
                  placeholder={t("phonePlaceholder")}
                  className={`${inputBaseClass} ps-9 pe-3 ${
                    fieldErrors.phone
                      ? "border-rose-400 focus:ring-rose-200"
                      : "border-[#E5DEC9] focus:border-[#D4AF37] focus:ring-[#D4AF37]/25"
                  }`}
                />
              </div>
              {fieldErrors.phone && (
                <p className="text-[11px] font-medium text-rose-600">
                  {fieldErrors.phone}
                </p>
              )}
            </div>

            {/* Password */}
            <div className="space-y-0.5">
              <label
                htmlFor={`${idPrefix}-password`}
                className="block text-[11px] font-semibold text-[#1A365D]"
              >
                {t("passwordLabel")}
              </label>
              <div className="relative">
                <Lock
                  size={14}
                  className="pointer-events-none absolute top-1/2 -translate-y-1/2 start-3 text-[#7A828E]"
                />
                <input
                  id={`${idPrefix}-password`}
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  disabled={isSubmitting}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    clearFieldError("password");
                  }}
                  placeholder={t("passwordPlaceholder")}
                  className={`${inputBaseClass} ps-9 pe-9 ${
                    fieldErrors.password
                      ? "border-rose-400 focus:ring-rose-200"
                      : "border-[#E5DEC9] focus:border-[#D4AF37] focus:ring-[#D4AF37]/25"
                  }`}
                />
                <button
                  type="button"
                  tabIndex={-1}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute top-1/2 -translate-y-1/2 end-2.5 p-1 text-[#7A828E] hover:text-[#1A365D] cursor-pointer"
                >
                  {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
              {fieldErrors.password && (
                <p className="text-[11px] font-medium text-rose-600">
                  {fieldErrors.password}
                </p>
              )}
            </div>
          </div>

          {/* Submit */}
          <div className="pt-0.5 space-y-2">
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full min-h-11 px-6 rounded-full font-bold text-sm sm:text-base bg-[#D4AF37] hover:bg-[#C9A22F] text-[#1A365D] shadow-md shadow-[#D4AF37]/20 hover:shadow-lg hover:shadow-[#D4AF37]/30 hover:-translate-y-0.5 active:translate-y-0 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-65 disabled:cursor-not-allowed disabled:hover:translate-y-0"
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  <span>{t("creatingAccount")}</span>
                </>
              ) : (
                <>
                  <span>{t("createAccountCta")}</span>
                  <ArrowRight size={16} className={isAr ? "rotate-180" : ""} />
                </>
              )}
            </button>

            <div className="text-center text-xs text-[#5C636C]">
              <span>{t("alreadyHaveAccount")} </span>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => handleModeSwitch("sign-in")}
                className="font-semibold text-[#1A365D] underline underline-offset-2 hover:text-[#9B7629] cursor-pointer"
              >
                {t("switchToSignIn")}
              </button>
            </div>
          </div>
        </form>
      ) : mode === "sign-in" ? (
        <form onSubmit={handleSignInSubmit} noValidate className="space-y-2.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {/* Email */}
            <div className="space-y-0.5">
              <label
                htmlFor={`${idPrefix}-signin-email`}
                className="block text-[11px] font-semibold text-[#1A365D]"
              >
                {t("emailLabel")}
              </label>
              <div className="relative">
                <Mail
                  size={14}
                  className="pointer-events-none absolute top-1/2 -translate-y-1/2 start-3 text-[#7A828E]"
                />
                <input
                  id={`${idPrefix}-signin-email`}
                  name="email"
                  type="email"
                  dir="ltr"
                  autoComplete="email"
                  required
                  disabled={isSubmitting}
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    clearFieldError("email");
                  }}
                  placeholder={t("emailPlaceholder")}
                  className={`${inputBaseClass} ps-9 pe-3 ${
                    fieldErrors.email
                      ? "border-rose-400 focus:ring-rose-200"
                      : "border-[#E5DEC9] focus:border-[#D4AF37] focus:ring-[#D4AF37]/25"
                  }`}
                />
              </div>
              {fieldErrors.email && (
                <p className="text-[11px] font-medium text-rose-600">
                  {fieldErrors.email}
                </p>
              )}
            </div>

            {/* Password */}
            <div className="space-y-0.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor={`${idPrefix}-signin-password`}
                  className="block text-[11px] font-semibold text-[#1A365D]"
                >
                  {t("passwordLabel")}
                </label>
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => handleModeSwitch("forgot-password")}
                  className="text-[11px] font-medium text-[#7A828E] hover:text-[#1A365D] underline underline-offset-2 cursor-pointer disabled:opacity-60"
                >
                  {t("forgotPassword")}
                </button>
              </div>
              <div className="relative">
                <Lock
                  size={14}
                  className="pointer-events-none absolute top-1/2 -translate-y-1/2 start-3 text-[#7A828E]"
                />
                <input
                  id={`${idPrefix}-signin-password`}
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  disabled={isSubmitting}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    clearFieldError("password");
                  }}
                  placeholder={t("passwordPlaceholder")}
                  className={`${inputBaseClass} ps-9 pe-9 ${
                    fieldErrors.password
                      ? "border-rose-400 focus:ring-rose-200"
                      : "border-[#E5DEC9] focus:border-[#D4AF37] focus:ring-[#D4AF37]/25"
                  }`}
                />
                <button
                  type="button"
                  tabIndex={-1}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute top-1/2 -translate-y-1/2 end-2.5 p-1 text-[#7A828E] hover:text-[#1A365D] cursor-pointer"
                >
                  {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
              {fieldErrors.password && (
                <p className="text-[11px] font-medium text-rose-600">
                  {fieldErrors.password}
                </p>
              )}
            </div>
          </div>

          {/* Submit */}
          <div className="pt-0.5 space-y-2">
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full min-h-11 px-6 rounded-full font-bold text-sm sm:text-base bg-[#D4AF37] hover:bg-[#C9A22F] text-[#1A365D] shadow-md shadow-[#D4AF37]/20 hover:shadow-lg hover:shadow-[#D4AF37]/30 hover:-translate-y-0.5 active:translate-y-0 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-65 disabled:cursor-not-allowed disabled:hover:translate-y-0"
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  <span>{t("signingIn")}</span>
                </>
              ) : (
                <>
                  <span>{t("signInCta")}</span>
                  <ArrowRight size={16} className={isAr ? "rotate-180" : ""} />
                </>
              )}
            </button>

            <div className="text-center text-xs text-[#5C636C]">
              <span>{t("newToMedlex")} </span>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => handleModeSwitch("register")}
                className="font-semibold text-[#1A365D] underline underline-offset-2 hover:text-[#9B7629] cursor-pointer"
              >
                {t("switchToRegister")}
              </button>
            </div>
          </div>
        </form>
      ) : (
        <ForgotPasswordForm
          variant="modal"
          initialEmail={email}
          initialPhone={phone}
          onBackToSignIn={() => handleModeSwitch("sign-in")}
          onResetSuccess={({ email: recoveredEmail, notice }) => {
            if (recoveredEmail) {
              setEmail(recoveredEmail);
            }
            setPassword("");
            setSuccessNotice(notice);
            onModeChange("sign-in");
          }}
        />
      )}
    </div>
  );
}
