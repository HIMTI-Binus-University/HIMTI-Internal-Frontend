import axios from "axios";
import { backendMessage } from "@/components/notification";

const FIELD_LABELS: Record<string, string> = {
  title: "Title",
  name: "Name",
  nim: "NIM",
  description: "Description",
  majors: "Majors",
  downloadUrl: "Download link",
  coverImageUrl: "Image link",
  accentColor: "Accent color",
  backgroundImageUrl: "Background image",
};

const SAVE_FAILED = "Nothing was saved. Check your connection and try again.";
// The server may still have finished the change, so do not claim it failed.
const TIMED_OUT =
  "The server took too long to answer, so this change may or may not have gone through. Check the list before you try again.";

/**
 * Explains a refused KIT request. The backend answers rejected input with only
 * "Validation error" plus a list of fields, so name the first field instead.
 * `rowName` names the row of a bulk import.
 */
export const kitError = (
  cause: unknown,
  fallback = SAVE_FAILED,
  rowName?: (index: number) => string | undefined
): { message: string; field?: string } => {
  if (axios.isAxiosError(cause) && !cause.response && cause.code === "ECONNABORTED") {
    return { message: TIMED_OUT };
  }
  const data: unknown = axios.isAxiosError(cause) ? cause.response?.data : undefined;
  const errors = (data as { errors?: unknown } | undefined)?.errors;
  const issue = Array.isArray(errors) ? errors[0] : undefined;
  if (typeof issue?.field !== "string" || typeof issue.message !== "string") {
    return { message: backendMessage(cause, fallback) };
  }

  const path = issue.field.split(".");
  const field: string = path[path.length - 1];
  const row = path.length > 1 ? rowName?.(Number(path[1])) : undefined;
  const label = FIELD_LABELS[field];
  return {
    field,
    message: `${row ? `"${row}": ` : ""}${label ? `${label}: ` : ""}${issue.message}`,
  };
};
