"use client";

import type React from "react";
import { useCallback, useState } from "react";
import { useTranslations } from "next-intl";
import {
  useResetPasswordMutation,
  useSendOtpMutation,
} from "@/components/marketing/authMutations";
import { resetPasswordSchema, sendOtpSchema } from "@/lib/auth/validation";

export interface UseForgotPasswordFlowOptions {
  initialEmail?: string;
  initialPhone?: string;
  onResetSuccess: (result: { email?: string; notice: string }) => void;
}

export function useForgotPasswordFlow({
  initialEmail = "",
  initialPhone = "",
  onResetSuccess,
}: UseForgotPasswordFlowOptions) {
  const checkoutT = useTranslations("checkout");
  const authT = useTranslations("auth");

  const sendOtp = useSendOtpMutation();
  const resetPassword = useResetPasswordMutation();

  const [recoveryStep, setRecoveryStep] = useState<"request" | "verify">(
    "request",
  );
  const [phone, setPhone] = useState(initialPhone);
  const [emailOrUsername, setEmailOrUsername] = useState(initialEmail);
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmPasswordError, setConfirmPasswordError] = useState<
    string | null
  >(null);

  const isSendingOtp = sendOtp.isPending;
  const isResettingPassword = resetPassword.isPending;
  const isSubmitting = isSendingOtp || isResettingPassword;

  const handleSendOtp = useCallback(
    (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      if (isSubmitting) return;
      setFormError(null);

      const trimmedPhone = phone.trim();
      const trimmedIdentifier = emailOrUsername.trim();

      if (!trimmedPhone || !trimmedIdentifier) {
        setFormError(checkoutT("recoveryRequiredFields"));
        return;
      }

      const validation = sendOtpSchema.safeParse({
        phone: trimmedPhone,
        emailOrUsername: trimmedIdentifier,
      });

      if (!validation.success) {
        const firstField = String(validation.error.issues[0]?.path[0] ?? "");
        setFormError(
          firstField === "phone"
            ? authT("validation.phone")
            : checkoutT("recoveryRequiredFields"),
        );
        return;
      }

      sendOtp.mutate(validation.data, {
        onSuccess: () => {
          setCode("");
          setNewPassword("");
          setConfirmPassword("");
          setConfirmPasswordError(null);
          setFormError(null);
          setRecoveryStep("verify");
        },
        onError: (err) => {
          setFormError(err.message);
        },
      });
    },
    [authT, checkoutT, emailOrUsername, isSubmitting, phone, sendOtp],
  );

  const handleResetPassword = useCallback(
    (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      if (isSubmitting) return;
      setFormError(null);
      setConfirmPasswordError(null);

      const trimmedCode = code.trim();
      if (!trimmedCode || !newPassword || !confirmPassword) {
        setFormError(checkoutT("resetRequiredFields"));
        return;
      }

      if (newPassword.length < 8 || newPassword.length > 72) {
        setFormError(authT("validation.password"));
        return;
      }

      if (newPassword !== confirmPassword) {
        setConfirmPasswordError(checkoutT("passwordsDoNotMatch"));
        return;
      }

      const trimmedIdentifier = emailOrUsername.trim();
      const validation = resetPasswordSchema.safeParse({
        phone: phone.trim(),
        emailOrUsername: trimmedIdentifier,
        code: trimmedCode,
        newPassword,
      });

      if (!validation.success) {
        setFormError(checkoutT("resetRequiredFields"));
        return;
      }

      resetPassword.mutate(validation.data, {
        onSuccess: () => {
          setCode("");
          setNewPassword("");
          setConfirmPassword("");
          setConfirmPasswordError(null);
          setFormError(null);
          setRecoveryStep("request");
          onResetSuccess({
            email: trimmedIdentifier.includes("@")
              ? trimmedIdentifier
              : undefined,
            notice: authT("resetSuccess"),
          });
        },
        onError: (err) => {
          setFormError(err.message);
        },
      });
    },
    [
      authT,
      checkoutT,
      code,
      confirmPassword,
      emailOrUsername,
      isSubmitting,
      newPassword,
      onResetSuccess,
      phone,
      resetPassword,
    ],
  );

  const goBackToRequest = useCallback(() => {
    setFormError(null);
    setConfirmPasswordError(null);
    setRecoveryStep("request");
  }, []);

  return {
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
  };
}
