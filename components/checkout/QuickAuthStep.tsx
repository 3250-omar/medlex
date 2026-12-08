"use client";

import React, { useId, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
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
  Sparkles,
  User,
} from "lucide-react";
import {
  useSignInMutation,
  useSignUpMutation,
} from "@/components/marketing/authMutations";
import {
  academyQueryKeys,
  type CurrentUser,
} from "@/app/[locale]/(marketing)/_apiCalls/academyQueries";
import { apiRequest } from "@/lib/api/client";
import { signInSchema, signUpSchema } from "@/lib/auth/validation";
import { trackSignUp } from "@/lib/analytics/events";

export interface QuickAuthStepProps {
  mode: "register" | "sign-in";
  onModeChange: (mode: "register" | "sign-in") => void;
  onAuthenticated: (user: CurrentUser | null, fallbackEmail: string) => void;
}

type AuthField = "fullName" | "email" | "phone" | "password";

export default function QuickAuthStep({
  mode,
  onModeChange,
  onAuthenticated,
}: QuickAuthStepProps) {
  const locale = useLocale();
  const isAr = locale === "ar";
  const t = useTranslations("checkout");
  const authT = useTranslations("auth");
  const queryClient = useQueryClient();
  const idPrefix = useId();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isRefreshingUser, setIsRefreshingUser] = useState(false);

  const [formError, setFormError] = useState<string | null>(null);
  const [confirmationNotice, setConfirmationNotice] = useState<string | null>(
    null,
  );
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<AuthField, string>>
  >({});

  const signUp = useSignUpMutation();
  const signIn = useSignInMutation();
  const isBusy = signUp.isPending || signIn.isPending || isRefreshingUser;

  const validationMessages: Record<AuthField, string> = {
    fullName: authT("validation.fullName"),
    email: authT("validation.email"),
    phone: authT("validation.phone"),
    password: authT("validation.password"),
  };

  const clearFieldError = (field: AuthField) => {
    setFieldErrors((prev) =>
      prev[field] ? { ...prev, [field]: undefined } : prev,
    );
  };

  const handleModeSwitch = (nextMode: "register" | "sign-in") => {
    if (isBusy || nextMode === mode) return;
    setFormError(null);
    setConfirmationNotice(null);
    setFieldErrors({});
    onModeChange(nextMode);
  };

  const syncUserAndProceed = async (fallbackEmail: string) => {
    setIsRefreshingUser(true);
    try {
      await queryClient.invalidateQueries({
        queryKey: academyQueryKeys.currentUser,
      });
      const freshUser = await queryClient.fetchQuery({
        queryKey: academyQueryKeys.currentUser,
        queryFn: () => apiRequest<CurrentUser | null>("/api/auth/me"),
        staleTime: 0,
      });
      onAuthenticated(freshUser, fallbackEmail);
    } finally {
      setIsRefreshingUser(false);
    }
  };

  const extractFieldErrors = (
    issues: ReadonlyArray<{ path: PropertyKey[] }>,
  ): Partial<Record<AuthField, string>> => {
    const next: Partial<Record<AuthField, string>> = {};
    for (const issue of issues) {
      const key = String(issue.path[0]) as AuthField;
      if (key in validationMessages && !next[key]) {
        next[key] = validationMessages[key];
      }
    }
    return next;
  };

  const handleRegisterSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isBusy) return;
    setFormError(null);
    setConfirmationNotice(null);

    const validation = signUpSchema.safeParse({
      fullName: fullName.trim(),
      username: "",
      email: email.trim(),
      phone: phone.trim(),
      password,
      examDate: "",
    });

    if (!validation.success) {
      setFieldErrors(extractFieldErrors(validation.error.issues));
      return;
    }

    setFieldErrors({});

    const formData = new FormData();
    formData.set("fullName", validation.data.fullName);
    formData.set("username", "");
    formData.set("email", validation.data.email);
    formData.set("phone", validation.data.phone);
    formData.set("password", validation.data.password);
    formData.set("examDate", "");

    signUp.mutate(formData, {
      onSuccess: async (result) => {
        trackSignUp(result.userId);
        if (result.requiresEmailConfirmation) {
          setConfirmationNotice(authT("confirmationRequired"));
          return;
        }
        await syncUserAndProceed(validation.data.email);
      },
      onError: (err) => {
        setFormError(err.message);
      },
    });
  };

  const handleSignInSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isBusy) return;
    setFormError(null);
    setConfirmationNotice(null);

    const validation = signInSchema.safeParse({
      email: email.trim(),
      password,
    });

    if (!validation.success) {
      setFieldErrors(extractFieldErrors(validation.error.issues));
      return;
    }

    setFieldErrors({});

    signIn.mutate(validation.data, {
      onSuccess: async () => {
        await syncUserAndProceed(validation.data.email);
      },
      onError: (err) => {
        setFormError(err.message);
      },
    });
  };

  const showExistingAccountHint =
    mode === "register" &&
    Boolean(formError && /already|registered|exists/i.test(formError));

  const inputBaseClass =
    "w-full h-11 rounded-xl border bg-white text-base sm:text-sm text-[#1A365D] placeholder:text-[#949BA3] focus:outline-none focus:ring-2 transition-all disabled:opacity-60";

  return (
    <div className="space-y-4">
      {/* Segmented Mode Toggle */}
      <div
        role="tablist"
        aria-label={authT("tabsLabel")}
        className="grid grid-cols-2 gap-1.5 rounded-xl bg-[#FAF8F5] border border-[#E5DEC9] p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mode === "register"}
          disabled={isBusy}
          onClick={() => handleModeSwitch("register")}
          className={`h-9 rounded-lg text-xs sm:text-[13px] font-semibold transition-all cursor-pointer ${
            mode === "register"
              ? "bg-[#1A365D] text-white shadow-xs"
              : "text-[#5C636C] hover:text-[#1A365D]"
          }`}
        >
          {t("tabCreateAccount")}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === "sign-in"}
          disabled={isBusy}
          onClick={() => handleModeSwitch("sign-in")}
          className={`h-9 rounded-lg text-xs sm:text-[13px] font-semibold transition-all cursor-pointer ${
            mode === "sign-in"
              ? "bg-[#1A365D] text-white shadow-xs"
              : "text-[#5C636C] hover:text-[#1A365D]"
          }`}
        >
          {t("tabSignIn")}
        </button>
      </div>

      {/* Inline context reassurance */}
      <div className="flex items-center gap-2 rounded-xl border border-[#EAE4D8] bg-[#FAF8F5] px-3.5 py-2.5 text-xs text-[#5C636C]">
        <Sparkles size={14} className="text-[#9B7629] shrink-0" />
        <span>{t("authContextNote")}</span>
      </div>

      {/* Confirmation Required Notice (defensive fallback) */}
      {confirmationNotice && (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-[#F0FDF4] p-3.5 flex items-start gap-2.5 text-xs text-emerald-900"
        >
          <CheckCircle2 size={16} className="text-emerald-700 shrink-0 mt-0.5" />
          <span>{confirmationNotice}</span>
        </div>
      )}

      {/* Form Error Alert */}
      {formError && (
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
        <form onSubmit={handleRegisterSubmit} noValidate className="space-y-3.5">
          {/* Full Name */}
          <div className="space-y-1">
            <label
              htmlFor={`${idPrefix}-fullname`}
              className="block text-xs font-semibold text-[#1A365D]"
            >
              {t("fullNameLabel")}
            </label>
            <div className="relative">
              <User
                size={15}
                className="pointer-events-none absolute top-1/2 -translate-y-1/2 start-3.5 text-[#7A828E]"
              />
              <input
                id={`${idPrefix}-fullname`}
                name="fullName"
                type="text"
                autoComplete="name"
                required
                disabled={isBusy}
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value);
                  clearFieldError("fullName");
                }}
                placeholder={t("fullNamePlaceholder")}
                className={`${inputBaseClass} ps-10 pe-3.5 ${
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

          {/* Email + Phone grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1">
              <label
                htmlFor={`${idPrefix}-email`}
                className="block text-xs font-semibold text-[#1A365D]"
              >
                {t("emailLabel")}
              </label>
              <div className="relative">
                <Mail
                  size={15}
                  className="pointer-events-none absolute top-1/2 -translate-y-1/2 start-3.5 text-[#7A828E]"
                />
                <input
                  id={`${idPrefix}-email`}
                  name="email"
                  type="email"
                  dir="ltr"
                  autoComplete="email"
                  required
                  disabled={isBusy}
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    clearFieldError("email");
                  }}
                  placeholder={t("emailPlaceholder")}
                  className={`${inputBaseClass} ps-10 pe-3.5 ${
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

            <div className="space-y-1">
              <label
                htmlFor={`${idPrefix}-phone`}
                className="block text-xs font-semibold text-[#1A365D]"
              >
                {t("phoneLabel")}
              </label>
              <div className="relative">
                <Phone
                  size={15}
                  className="pointer-events-none absolute top-1/2 -translate-y-1/2 start-3.5 text-[#7A828E]"
                />
                <input
                  id={`${idPrefix}-phone`}
                  name="phone"
                  type="tel"
                  dir="ltr"
                  autoComplete="tel"
                  required
                  disabled={isBusy}
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    clearFieldError("phone");
                  }}
                  placeholder={t("phonePlaceholder")}
                  className={`${inputBaseClass} ps-10 pe-3.5 ${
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
          </div>

          {/* Password */}
          <div className="space-y-1">
            <label
              htmlFor={`${idPrefix}-password`}
              className="block text-xs font-semibold text-[#1A365D]"
            >
              {t("passwordLabel")}
            </label>
            <div className="relative">
              <Lock
                size={15}
                className="pointer-events-none absolute top-1/2 -translate-y-1/2 start-3.5 text-[#7A828E]"
              />
              <input
                id={`${idPrefix}-password`}
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                required
                disabled={isBusy}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  clearFieldError("password");
                }}
                placeholder={t("passwordPlaceholder")}
                className={`${inputBaseClass} ps-10 pe-11 ${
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
                className="absolute top-1/2 -translate-y-1/2 end-3 p-1 text-[#7A828E] hover:text-[#1A365D] cursor-pointer"
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            {fieldErrors.password && (
              <p className="text-[11px] font-medium text-rose-600">
                {fieldErrors.password}
              </p>
            )}
          </div>

          {/* Submit */}
          <div className="pt-1 space-y-2.5">
            <button
              type="submit"
              disabled={isBusy}
              className="w-full min-h-12 px-6 rounded-full font-bold text-sm sm:text-base bg-[#D4AF37] hover:bg-[#C9A22F] text-[#1A365D] shadow-md shadow-[#D4AF37]/20 hover:shadow-lg hover:shadow-[#D4AF37]/30 hover:-translate-y-0.5 active:translate-y-0 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-65 disabled:cursor-not-allowed disabled:hover:translate-y-0"
            >
              {isBusy ? (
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
                disabled={isBusy}
                onClick={() => handleModeSwitch("sign-in")}
                className="font-semibold text-[#1A365D] underline underline-offset-2 hover:text-[#9B7629] cursor-pointer"
              >
                {t("switchToSignIn")}
              </button>
            </div>
          </div>
        </form>
      ) : (
        <form onSubmit={handleSignInSubmit} noValidate className="space-y-3.5">
          {/* Email */}
          <div className="space-y-1">
            <label
              htmlFor={`${idPrefix}-signin-email`}
              className="block text-xs font-semibold text-[#1A365D]"
            >
              {t("emailLabel")}
            </label>
            <div className="relative">
              <Mail
                size={15}
                className="pointer-events-none absolute top-1/2 -translate-y-1/2 start-3.5 text-[#7A828E]"
              />
              <input
                id={`${idPrefix}-signin-email`}
                name="email"
                type="email"
                dir="ltr"
                autoComplete="email"
                required
                disabled={isBusy}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  clearFieldError("email");
                }}
                placeholder={t("emailPlaceholder")}
                className={`${inputBaseClass} ps-10 pe-3.5 ${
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
          <div className="space-y-1">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor={`${idPrefix}-signin-password`}
                className="block text-xs font-semibold text-[#1A365D]"
              >
                {t("passwordLabel")}
              </label>
              <a
                href={`/${locale}/auth?tab=forgot-password`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[11px] font-medium text-[#7A828E] hover:text-[#1A365D] underline underline-offset-2"
              >
                {t("forgotPassword")}
              </a>
            </div>
            <div className="relative">
              <Lock
                size={15}
                className="pointer-events-none absolute top-1/2 -translate-y-1/2 start-3.5 text-[#7A828E]"
              />
              <input
                id={`${idPrefix}-signin-password`}
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                required
                disabled={isBusy}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  clearFieldError("password");
                }}
                placeholder={t("passwordPlaceholder")}
                className={`${inputBaseClass} ps-10 pe-11 ${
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
                className="absolute top-1/2 -translate-y-1/2 end-3 p-1 text-[#7A828E] hover:text-[#1A365D] cursor-pointer"
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            {fieldErrors.password && (
              <p className="text-[11px] font-medium text-rose-600">
                {fieldErrors.password}
              </p>
            )}
          </div>

          {/* Submit */}
          <div className="pt-1 space-y-2.5">
            <button
              type="submit"
              disabled={isBusy}
              className="w-full min-h-12 px-6 rounded-full font-bold text-sm sm:text-base bg-[#D4AF37] hover:bg-[#C9A22F] text-[#1A365D] shadow-md shadow-[#D4AF37]/20 hover:shadow-lg hover:shadow-[#D4AF37]/30 hover:-translate-y-0.5 active:translate-y-0 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-65 disabled:cursor-not-allowed disabled:hover:translate-y-0"
            >
              {isBusy ? (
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
                disabled={isBusy}
                onClick={() => handleModeSwitch("register")}
                className="font-semibold text-[#1A365D] underline underline-offset-2 hover:text-[#9B7629] cursor-pointer"
              >
                {t("switchToRegister")}
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
