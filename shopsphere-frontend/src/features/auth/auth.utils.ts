import type { ApiErrorPayload } from "./auth.types";

const looksLikeHtml = (value: string): boolean => {
  const trimmed = value.trim().toLowerCase();
  return (
    trimmed.startsWith("<!doctype html") ||
    trimmed.startsWith("<html") ||
    trimmed.includes("<body")
  );
};

export const getAuthErrorMessage = (
  error: unknown,
  fallback = "Something went wrong. Please try again."
): string => {
  if (!error) return fallback;

  if (typeof error === "string") {
    return looksLikeHtml(error) ? fallback : error;
  }

  const payload = error as ApiErrorPayload;

  if (typeof payload.detail === "string" && payload.detail.trim()) {
    return looksLikeHtml(payload.detail) ? fallback : payload.detail;
  }

  if (typeof payload.message === "string" && payload.message.trim()) {
    return looksLikeHtml(payload.message) ? fallback : payload.message;
  }

  const values = Object.values(payload).flat(Infinity);
  const firstMessage = values.find(
    (value) => typeof value === "string" && value.trim()
  );

  if (typeof firstMessage === "string" && !looksLikeHtml(firstMessage)) {
    return firstMessage;
  }

  return fallback;
};

export const getAuthErrorField = (
  error: unknown,
  field: string
): string | null => {
  if (!error || typeof error !== "object") return null;

  const value = (error as Record<string, unknown>)[field];
  if (!value) return null;

  if (typeof value === "string") return value;
  if (Array.isArray(value) && typeof value[0] === "string") return value[0];

  return null;
};
