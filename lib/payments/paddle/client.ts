"use client";

import type {
  CheckoutOpenOptions,
  Paddle,
  PaddleEventData,
} from "@paddle/paddle-js";

type PaddleCheckoutEventHandler = (event: PaddleEventData) => void;

export type OpenPaddleCheckoutOptions = {
  transactionId: string;
  locale: "en" | "ar";
  onEvent: PaddleCheckoutEventHandler;
  displayMode?: "overlay" | "inline";
  frameTarget?: string;
  frameInitialHeight?: number;
  frameStyle?: string;
  customerEmail?: string | null;
};

let paddlePromise: Promise<Paddle | undefined> | null = null;
let activeEventHandler: PaddleCheckoutEventHandler | null = null;

function getPaddleClientConfig(): {
  token: string;
  environment: "sandbox" | "production";
} {
  const token = process.env.NEXT_PUBLIC_PADDLE_CLIENT_TOKEN?.trim();
  const environment = process.env.NEXT_PUBLIC_PADDLE_ENV?.trim().toLowerCase();

  if (!token) {
    throw new Error("Paddle client token is not configured");
  }
  if (environment !== "sandbox" && environment !== "production") {
    throw new Error("Paddle environment is not configured");
  }

  return { token, environment };
}

async function getPaddle(): Promise<Paddle> {
  if (!paddlePromise) {
    const { initializePaddle } = await import("@paddle/paddle-js");
    const config = getPaddleClientConfig();

    paddlePromise = initializePaddle({
      token: config.token,
      environment: config.environment,
      eventCallback: (event) => activeEventHandler?.(event),
    });
  }

  const paddle = await paddlePromise;
  if (!paddle) {
    paddlePromise = null;
    throw new Error("Paddle Checkout could not be initialized");
  }

  return paddle;
}

export async function openPaddleCheckout({
  transactionId,
  locale,
  onEvent,
  displayMode = "overlay",
  frameTarget,
  frameInitialHeight,
  frameStyle,
  customerEmail,
}: OpenPaddleCheckoutOptions): Promise<void> {
  if (displayMode === "inline" && !frameTarget?.trim()) {
    throw new Error("Paddle inline checkout requires a frameTarget class name");
  }

  activeEventHandler = onEvent;
  const paddle = await getPaddle();

  const trimmedEmail = customerEmail?.trim();
  const settings: CheckoutOpenOptions["settings"] =
    displayMode === "inline"
      ? {
          displayMode: "inline",
          theme: "light",
          locale,
          variant: "one-page",
          frameTarget: frameTarget!.trim(),
          frameInitialHeight: frameInitialHeight ?? 450,
          frameStyle:
            frameStyle ??
            "width: 100%; min-width: 312px; background-color: transparent; border: none;",
        }
      : {
          displayMode: "overlay",
          theme: "light",
          locale,
          variant: "one-page",
        };

  const openOptions: CheckoutOpenOptions = {
    transactionId,
    settings,
    ...(trimmedEmail ? { customer: { email: trimmedEmail } } : {}),
  };

  paddle.Checkout.open(openOptions);
}

export function closePaddleCheckout(): void {
  activeEventHandler = null;
  try {
    window.Paddle?.Checkout.close();
  } catch {
    // Ignore errors when Paddle Checkout is not initialized or already closed.
  }
}