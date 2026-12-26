import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import apiClient from "@/config/api-client";
import { Api } from "@/constants/api";
import type { components } from "@/generated/openapi";
import type {
  CourseGroup,
  CourseGroupListResponse,
  CreateCourseGroupPayload,
  CreateResponsiPayload,
  ResponsiDetail,
  ResponsiDetailResponse,
  ResponsiEditorCandidate,
  ResponsiListResponse,
  ResponsiQueryParams,
  ResponsiVersionsResponse,
  UpdateCourseGroupPayload,
  UpdateResponsiPayload,
  EducationVideo,
  EducationVideoPayload,
  EducationVideoListResponse,
  EducationVideoQueryParams,
  EducationVideoStatus,
  EducationSession,
  EducationAnnouncement,
  EducationRoleMutationResponse,
  EducationRoleName,
  EducationRolesListResponse,
  EducationRolesQueryParams,
} from "@/types/education";

export const educationKeys = {
  announcement: ["education", "announcement"] as const,
  roles: ["education", "roles"] as const,
  courseGroups: ["education", "course-groups"] as const,
  videos: ["education", "videos"] as const,
  sessions: ["education", "study-clubs", "video-options"] as const,
  responsies: ["education", "responsies"] as const,
  responsi: (id: string) => ["education", "responsies", id] as const,
  responsiVersions: (id: string) =>
    ["education", "responsies", id, "versions"] as const,
};

const invalidateVideoCounts = (client: ReturnType<typeof useQueryClient>) =>
  Promise.all([
    client.invalidateQueries({ queryKey: educationKeys.videos }),
    client.invalidateQueries({ queryKey: educationKeys.courseGroups }),
  ]);

export const useGetEducationAnnouncement = () =>
  useQuery({
    queryKey: educationKeys.announcement,
    queryFn: () =>
      apiClient
        .get<{ data: EducationAnnouncement }>(Api.educationAnnouncement)
        .then((response) => response.data.data),
  });

export const useUpdateEducationAnnouncement = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: EducationAnnouncement) =>
      apiClient
        .put<{ data: EducationAnnouncement }>(Api.educationAnnouncement, payload)
        .then((response) => response.data.data),
    onSuccess: (data) => {
      queryClient.setQueryData(educationKeys.announcement, data);
    },
  });
};

export const useGetEducationRoles = (
  params?: EducationRolesQueryParams,
  enabled = true,
) =>
  useQuery({
    queryKey: [...educationKeys.roles, params],
    enabled,
    queryFn: () =>
      apiClient
        .get<EducationRolesListResponse>(Api.educationRoles, { params })
        .then((response) => response.data),
  });

export const useGrantEducationRole = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      userId,
      roleName,
    }: {
      userId: string;
      roleName: EducationRoleName;
    }) =>
      apiClient
        .post<EducationRoleMutationResponse>(
          `${Api.educationRoles}/${encodeURIComponent(userId)}/grant`,
          { roleName },
        )
        .then((response) => response.data.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: educationKeys.roles });
    },
  });
};

export const useRevokeEducationRole = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      userId,
      roleName,
    }: {
      userId: string;
      roleName: EducationRoleName;
    }) =>
      apiClient
        .delete<EducationRoleMutationResponse>(
          `${Api.educationRoles}/${encodeURIComponent(userId)}/revoke`,
          { data: { roleName } },
        )
        .then((response) => response.data.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: educationKeys.roles });
    },
  });
};

export const useGetEducationSessions = (enabled = true) =>
  useQuery({
    queryKey: educationKeys.sessions,
    enabled,
    queryFn: async ({ signal }): Promise<EducationSession[]> => {
      const sessions: EducationSession[] = [];
      let page = 1;
      let totalPages: number;

      do {
        const { data } = await apiClient.get<components["schemas"]["StudyClubListResponse"]>(
          Api.studyClubs,
          { params: { schedule: "all", page, limit: 100 }, signal },
        );

        for (const session of data.data) {
          sessions.push({
            id: session.id,
            title: session.title,
            type: session.type === "Study Club" ? "STUDY_CLUB" : "RESPONSI",
            courseId: session.courseId,
            course: { id: session.courseId, name: session.course },
            startsAt: session.startsAt,
          });
        }

        totalPages = data.pagination.totalPages;
        page += 1;
      } while (page <= totalPages);

      return sessions;
    },
  });

export const useGetEducationVideos = (params: EducationVideoQueryParams) =>
  useQuery({
    queryKey: [...educationKeys.videos, params],
    refetchOnMount: "always",
    queryFn: () =>
      apiClient
        .get<EducationVideoListResponse>(Api.educationVideos, { params })
        .then((response) => response.data),
  });

export const useCreateEducationVideo = () => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (payload: EducationVideoPayload) =>
      apiClient
        .post<{ data: EducationVideo }>(Api.educationVideos, payload)
        .then((response) => response.data.data),
    onSuccess: () => invalidateVideoCounts(client),
  });
};

export const useUpdateEducationVideo = () => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...payload }: Partial<EducationVideoPayload> & {
      id: string;
      status?: EducationVideoStatus;
    }) =>
      apiClient
        .patch<{ data: EducationVideo }>(`${Api.educationVideos}/${encodeURIComponent(id)}`, payload)
        .then((response) => response.data.data),
    onSuccess: () => invalidateVideoCounts(client),
  });
};

export const useDeleteEducationVideo = () => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiClient.delete(`${Api.educationVideos}/${encodeURIComponent(id)}`),
    onSuccess: () => invalidateVideoCounts(client),
  });
};

export const useGetCourseGroups = (search?: string) =>
  useQuery({
    queryKey: [...educationKeys.courseGroups, search ?? ""],
    queryFn: () =>
      apiClient
        .get<CourseGroupListResponse>(Api.courseGroups, {
          params: search ? { search } : undefined,
        })
        .then((response) => response.data.data),
  });

export const useCreateCourseGroup = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateCourseGroupPayload) =>
      apiClient
        .post<{ data: CourseGroup }>(Api.courseGroups, payload)
        .then((response) => response.data.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: educationKeys.courseGroups });
    },
  });
};

export const useUpdateCourseGroup = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      ...payload
    }: UpdateCourseGroupPayload & { id: string }) =>
      apiClient
        .patch<{ data: CourseGroup }>(`${Api.courseGroups}/${id}`, payload)
        .then((response) => response.data.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: educationKeys.courseGroups });
    },
  });
};

export const useGetResponsies = (params?: ResponsiQueryParams) =>
  useQuery({
    queryKey: [...educationKeys.responsies, params],
    queryFn: () =>
      apiClient
        .get<ResponsiListResponse>(Api.responsi, {
          params,
        })
        .then((response) => response.data),
  });

export const useGetResponsi = (id?: string) =>
  useQuery({
    queryKey: educationKeys.responsi(id ?? ""),
    queryFn: () =>
      apiClient
        .get<ResponsiDetailResponse>(`${Api.responsi}/${id}`)
        .then((response) => response.data.data),
    enabled: Boolean(id && !id.startsWith("draft-")),
    // The editor reads this once when it opens, so it must never start from an old copy.
    gcTime: 0,
  });

export const useGetResponsiVersions = (id?: string) =>
  useQuery({
    queryKey: educationKeys.responsiVersions(id ?? ""),
    queryFn: () =>
      apiClient
        .get<ResponsiVersionsResponse>(`${Api.responsi}/${id}/versions`)
        .then((response) => response.data.data),
    enabled: Boolean(id && !id.startsWith("draft-")),
  });

export const useCreateResponsi = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateResponsiPayload) =>
      apiClient
        .post<ResponsiDetailResponse>(Api.responsi, payload)
        .then((response) => response.data.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: educationKeys.responsies });
      queryClient.invalidateQueries({ queryKey: educationKeys.courseGroups });
    },
  });
};

export const useUpdateResponsi = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      ...payload
    }: UpdateResponsiPayload & { id: string }) =>
      apiClient
        .patch<ResponsiDetailResponse>(`${Api.responsi}/${id}`, payload)
        .then((response) => response.data.data),
    onSuccess: (data: ResponsiDetail) => {
      queryClient.invalidateQueries({ queryKey: educationKeys.responsies });
      queryClient.invalidateQueries({ queryKey: educationKeys.courseGroups });
      if (data?.id) {
        queryClient.invalidateQueries({
          queryKey: educationKeys.responsi(data.id),
        });
        queryClient.invalidateQueries({
          queryKey: educationKeys.responsiVersions(data.id),
        });
      }
    },
  });
};

export const useGetResponsiEditorCandidates = (search: string) =>
  useQuery({
    queryKey: [...educationKeys.responsies, "editor-candidates", search],
    queryFn: () =>
      apiClient
        .get<{ data: ResponsiEditorCandidate[] }>(`${Api.responsi}/editor-candidates`, {
          params: { search },
        })
        .then(({ data }) => data.data),
    enabled: search.length >= 2,
  });

export const useAssignResponsiEditors = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, editorIds }: { id: string; editorIds: string[] }) =>
      apiClient
        .put<ResponsiDetailResponse>(`${Api.responsi}/${id}/editors`, { editorIds })
        .then(({ data }) => data.data),
    onSuccess: (data) => {
      queryClient.setQueryData(educationKeys.responsi(data.id), data);
    },
  });
};

export const useApproveResponsi = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) =>
      apiClient
        .post<ResponsiDetailResponse>(`${Api.responsi}/${id}/approve`)
        .then(({ data }) => data.data),
    onSuccess: (data) => {
      queryClient.setQueryData(educationKeys.responsi(data.id), data);
    },
  });
};

export const useRestoreResponsiVersion = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, versionId }: { id: string; versionId: string }) =>
      apiClient
        .post<ResponsiDetailResponse>(
          `${Api.responsi}/${id}/versions/${versionId}/restore`,
        )
        .then((response) => response.data.data),
    onSuccess: (data) => {
      queryClient.setQueryData(educationKeys.responsi(data.id), data);
      queryClient.invalidateQueries({ queryKey: educationKeys.responsies });
    },
  });
};

export const useDeleteResponsi = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) =>
      apiClient
        .delete(`${Api.responsi}/${id}`)
        .then((response) => response.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: educationKeys.responsies });
      queryClient.invalidateQueries({ queryKey: educationKeys.courseGroups });
    },
  });
};
