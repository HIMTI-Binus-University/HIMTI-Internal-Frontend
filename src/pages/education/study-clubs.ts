import type { operations } from "@/generated/openapi";

export type StudyClubSession =
  operations["getStudyClub"]["responses"][200]["content"]["application/json"]["data"] & {
    lecturer?: string | null;
  };
export type StudyClubPayload =
  operations["createStudyClub"]["requestBody"]["content"]["application/json"] & {
    lecturer?: string | null;
  };

export function sessionStatus(session: StudyClubSession, now = Date.now()) {
  if (Date.parse(session.endsAt) <= now) return "Past";
  if (Date.parse(session.startsAt) <= now) return "Ongoing";
  return "Upcoming";
}

export const formatSessionDate = (value: string) =>
  new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(new Date(value));

export const formatSessionTime = (value: string) =>
  new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Asia/Jakarta",
  }).format(new Date(value));

export const toWibInput = (value: string) =>
  new Date(Date.parse(value) + 7 * 60 * 60 * 1000).toISOString().slice(0, 16);

export function formatCampus(location?: string | null) {
  return location?.replace(/^Kemanggisan \/ Anggrek Campus(?= · |$)/, "Anggrek")
    .replace(/^Syahdan Campus(?= · |$)/, "Syahdan");
}
