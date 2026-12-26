import { isAxiosError } from "axios";

import { backendMessage } from "@/components/notification";

const createdAtFormatter = new Intl.DateTimeFormat("en-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  timeZone: "Asia/Jakarta",
  timeZoneName: "short",
});

export const formatUrlCreatedAt = (value?: string | null): string => {
  if (!value) return "Date unavailable";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date unavailable";

  return createdAtFormatter.format(date);
};

/** Keeps the address as typed and only adds https:// when no scheme is given. */
export const toTargetUrl = (input: string): string => {
  const url = input.trim();
  return !url || /^[a-z][a-z\d+.-]*:\//i.test(url) ? url : `https://${url}`;
};

type ErrorBody = { code?: unknown; errors?: unknown } | null | undefined;

const isDuplicate = (cause: unknown) =>
  isAxiosError<ErrorBody>(cause) &&
  cause.response?.data?.code === "DUPLICATE_RESOURCE";

/** The reason an action failed, in words that make sense to the user. */
export const linkErrorMessage = (
  cause: unknown,
  fallback: string,
  duplicateMessage = fallback,
): string => {
  if (isAxiosError(cause)) {
    if (!cause.response) {
      return "Could not reach the server. Check your connection and try again.";
    }
    if (cause.response.status >= 500) return fallback;
    if (isDuplicate(cause)) return duplicateMessage;
  }
  return backendMessage(cause, fallback);
};

export type LinkFormErrors = {
  originalUrl?: string;
  shortCode?: string;
  form?: string;
};

/** Mirrors the backend rules so mistakes are caught before sending. */
export const validateLinkForm = (values: {
  originalUrl: string;
  shortCode: string;
}): LinkFormErrors => {
  const errors: LinkFormErrors = {};
  if (!values.originalUrl) errors.originalUrl = "Target link is required";

  if (!values.shortCode) errors.shortCode = "Short code is required";
  else if (!/^[a-zA-Z0-9]+$/.test(values.shortCode))
    errors.shortCode = "Use only letters and numbers";
  else if (values.shortCode.length < 3)
    errors.shortCode = "Use at least 3 characters";
  else if (values.shortCode.length > 100)
    errors.shortCode = "Use at most 100 characters";
  return errors;
};

/** Places a failed save next to the field it is about, when that is known. */
export const getLinkFormErrors = (cause: unknown): LinkFormErrors => {
  if (isDuplicate(cause)) {
    return { shortCode: "This short code is already taken. Try another one." };
  }

  const found: LinkFormErrors = {};
  const add = (field: unknown, message: unknown) => {
    if (typeof message !== "string") return;
    const key =
      field === "originalUrl" || field === "shortCode" ? field : "form";
    found[key] ??= message;
  };

  const errors = isAxiosError<ErrorBody>(cause)
    ? cause.response?.data?.errors
    : undefined;
  if (Array.isArray(errors)) {
    // Workspace links: a list of validation issues.
    for (const issue of errors) add(issue?.path?.[0], issue?.message);
  } else if (errors && typeof errors === "object") {
    // Personal links: messages grouped by field.
    for (const [field, value] of Object.entries(errors))
      add(field, value?._errors?.[0]);
  }

  return Object.keys(found).length
    ? found
    : {
        form: linkErrorMessage(
          cause,
          "The link could not be saved. Please try again.",
        ),
      };
};
