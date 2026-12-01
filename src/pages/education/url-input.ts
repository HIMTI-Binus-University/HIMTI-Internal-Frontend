import { normalizeHttpUrlInput } from "@/utils/http-url";

export function normalizeEducationUrl(value: string): string | null {
  const input = value.trim();
  if (!input) return "";
  if (/[\s\\]/.test(input) || /^(?:\/|https?:\/\/\/)/i.test(input)) return null;

  try {
    const normalized = normalizeHttpUrlInput(input);
    const url = new URL(normalized);
    if (!/^https?:\/\//i.test(input) && !url.hostname.includes(".")) return null;
    return normalized.length <= 2048 ? normalized : null;
  } catch {
    return null;
  }
}
