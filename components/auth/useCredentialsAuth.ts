"use client";

import { useCallback, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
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

export type AuthField = keyof typeof signUpSchema.shape;

export interface SubmitSignInInput {
  email: string;
  password: string;
}

export interface SubmitSignUpInput {
  fullName: string;
  username?: string;
  email: string;
  phone: string;
  password: string;
  examDate?: string;
  profileImage?: File | null;
}

export interface UseCredentialsAuthOptions {
  /**
   * When true, fetches fresh `/api/auth/me` after invalidation and passes it to `onAuthenticated`.
   * Set false for full-page redirect flows that only need cache invalidation.
   */
  fetchFreshUser?: boolean;
  /**
   * Optional delay (ms) after `trackSignUp` fires before calling `onAuthenticated`.
   */
  postSignUpTrackDelayMs?: number;
  onAuthenticated: (result: {
    user: CurrentUser | null;
    email: string;
    userId: string;
  }) => Promise<void> | void;
}

export function useCredentialsAuth({
  fetchFreshUser = false,
  postSignUpTrackDelayMs = 0,
  onAuthenticated,
}: UseCredentialsAuthOptions) {
  const authT = useTranslations("auth");
  const queryClient = useQueryClient();

  const signInMutation = useSignInMutation();
  const signUpMutation = useSignUpMutation();

  const [formError, setFormError] = useState<string | null>(null);
  const [confirmationNotice, setConfirmationNotice] = useState<string | null>(
    null,
  );
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<AuthField, string>>
  >({});
  const [isRefreshingUser, setIsRefreshingUser] = useState(false);

  const validationMessages = useMemo<Record<AuthField, string>>(
    () => ({
      fullName: authT("validation.fullName"),
      username: authT("validation.username"),
      email: authT("validation.email"),
      phone: authT("validation.phone"),
      password: authT("validation.password"),
      examDate: authT("validation.examDate"),
    }),
    [authT],
  );

  const extractFieldErrors = useCallback(
    (issues: ReadonlyArray<{ path: PropertyKey[] }>) => {
      const next: Partial<Record<AuthField, string>> = {};
      for (const issue of issues) {
        const field = String(issue.path[0]) as AuthField;
        if (field in validationMessages && !next[field]) {
          next[field] = validationMessages[field];
        }
      }
      return next;
    },
    [validationMessages],
  );

  const validateField = useCallback(
    (field: AuthField, value: string) => {
      const result = signUpSchema.shape[field].safeParse(value);
      setFieldErrors((current) => ({
        ...current,
        [field]: result.success ? undefined : validationMessages[field],
      }));
    },
    [validationMessages],
  );

  const clearFieldError = useCallback((field: AuthField) => {
    setFieldErrors((current) => {
      if (!current[field]) return current;
      return { ...current, [field]: undefined };
    });
  }, []);

  const resetErrors = useCallback(() => {
    setFormError(null);
    setConfirmationNotice(null);
    setFieldErrors({});
  }, []);

  const syncUserAndComplete = useCallback(
    async (userId: string, email: string) => {
      setIsRefreshingUser(true);
      try {
        await queryClient.invalidateQueries({
          queryKey: academyQueryKeys.currentUser,
        });
        let freshUser: CurrentUser | null = null;
        if (fetchFreshUser) {
          freshUser = await queryClient.fetchQuery({
            queryKey: academyQueryKeys.currentUser,
            queryFn: () => apiRequest<CurrentUser | null>("/api/auth/me"),
            staleTime: 0,
          });
        }
        await onAuthenticated({ user: freshUser, email, userId });
      } finally {
        setIsRefreshingUser(false);
      }
    },
    [fetchFreshUser, onAuthenticated, queryClient],
  );

  const isSubmitting =
    signInMutation.isPending || signUpMutation.isPending || isRefreshingUser;

  const submitSignIn = useCallback(
    (input: SubmitSignInInput) => {
      if (isSubmitting) return;
      setFormError(null);
      setConfirmationNotice(null);

      const validation = signInSchema.safeParse({
        email: input.email.trim(),
        password: input.password,
      });
      if (!validation.success) {
        setFieldErrors(extractFieldErrors(validation.error.issues));
        return;
      }

      setFieldErrors({});

      signInMutation.mutate(validation.data, {
        onSuccess: (result) => {
          void syncUserAndComplete(result.userId, validation.data.email);
        },
        onError: (error) => {
          setFormError(error.message);
        },
      });
    },
    [extractFieldErrors, isSubmitting, signInMutation, syncUserAndComplete],
  );

  const submitSignUp = useCallback(
    (input: SubmitSignUpInput) => {
      if (isSubmitting) return;
      setFormError(null);
      setConfirmationNotice(null);

      const validation = signUpSchema.safeParse({
        fullName: input.fullName.trim(),
        username: (input.username ?? "").trim(),
        email: input.email.trim(),
        phone: input.phone.trim(),
        password: input.password,
        examDate: (input.examDate ?? "").trim(),
      });

      if (!validation.success) {
        setFieldErrors(extractFieldErrors(validation.error.issues));
        return;
      }

      setFieldErrors({});

      const formData = new FormData();
      Object.entries(validation.data).forEach(([key, value]) => {
        formData.set(key, String(value ?? ""));
      });
      if (input.profileImage) {
        formData.set("profileImage", input.profileImage);
      }

      signUpMutation.mutate(formData, {
        onSuccess: async (result) => {
          const tracked = trackSignUp(result.userId);
          if (result.requiresEmailConfirmation) {
            setConfirmationNotice(authT("confirmationRequired"));
            return;
          }
          if (tracked && postSignUpTrackDelayMs > 0) {
            await new Promise((resolve) =>
              setTimeout(resolve, postSignUpTrackDelayMs),
            );
          }
          await syncUserAndComplete(result.userId, validation.data.email);
        },
        onError: (error) => {
          setFormError(error.message);
        },
      });
    },
    [
      authT,
      extractFieldErrors,
      isSubmitting,
      postSignUpTrackDelayMs,
      signUpMutation,
      syncUserAndComplete,
    ],
  );

  return {
    formError,
    setFormError,
    confirmationNotice,
    fieldErrors,
    isSubmitting,
    isSigningIn: signInMutation.isPending,
    isSigningUp: signUpMutation.isPending,
    validateField,
    clearFieldError,
    resetErrors,
    submitSignIn,
    submitSignUp,
  };
}
