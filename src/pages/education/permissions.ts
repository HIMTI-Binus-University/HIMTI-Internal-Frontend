import type { HimtiPermission } from "@/types/route";

/** What a person may do with summaries. Mirrors the checks in the backend. */
export const summaryAccess = (permissions: readonly string[] = []) => {
  const canManage = permissions.includes("manage_education");
  const has = (...names: HimtiPermission[]) =>
    canManage || names.some((name) => permissions.includes(name));

  const canPublish = has("publish_education_summary", "publish_responsi");
  const canArchive = has("archive_education_summary", "publish_responsi");

  return {
    canManage,
    canCreate: has(
      "create_education_summary",
      "edit_education_summary",
      "edit_responsi",
    ),
    /** Without canManage, editing also needs an assignment to the summary. */
    canEditAssigned: has("edit_education_summary", "edit_responsi"),
    canReview: has("review_education_summary", "publish_responsi"),
    canPublish,
    canArchive,
    canReturnToDraft: canPublish || canArchive,
  };
};
