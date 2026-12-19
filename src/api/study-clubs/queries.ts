import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import apiClient from "@/config/api-client";
import { Api } from "@/constants/api";
import type { operations } from "@/generated/openapi";
import { educationKeys } from "@/api/education/queries";
type StudyClubPayload =
  operations["createStudyClub"]["requestBody"]["content"]["application/json"] & {
    lecturer?: string | null;
  };

type ListQuery = NonNullable<
  operations["listStudyClubs"]["parameters"]["query"]
>;
type StudyClubSessionData =
  operations["getStudyClub"]["responses"][200]["content"]["application/json"]["data"] & {
    lecturer?: string | null;
  };
type ListResponse = Omit<
  operations["listStudyClubs"]["responses"][200]["content"]["application/json"],
  "data"
> & { data: StudyClubSessionData[] };
type SessionResponse = Omit<
  operations["getStudyClub"]["responses"][200]["content"]["application/json"],
  "data"
> & { data: StudyClubSessionData };
const keys = ["education", "study-clubs"] as const;

export const useGetStudyClubs = (params: ListQuery) =>
  useQuery({
    queryKey: [...keys, params],
    queryFn: () =>
      apiClient
        .get<ListResponse>(Api.studyClubs, { params })
        .then((response) => response.data),
    refetchInterval: 30_000,
  });

export const useCreateStudyClub = () => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (payload: StudyClubPayload) =>
      apiClient
        .post<SessionResponse>(Api.studyClubs, payload)
        .then((response) => response.data.data),
    onSuccess: () => Promise.all([
      client.invalidateQueries({ queryKey: keys }),
      client.invalidateQueries({ queryKey: educationKeys.courseGroups }),
    ]),
  });
};

export const useUpdateStudyClub = () => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: StudyClubPayload }) =>
      apiClient
        .patch<SessionResponse>(
          `${Api.studyClubs}/${encodeURIComponent(id)}`,
          payload,
        )
        .then((response) => response.data.data),
    onSuccess: () => Promise.all([
      client.invalidateQueries({ queryKey: keys }),
      client.invalidateQueries({ queryKey: educationKeys.courseGroups }),
      client.invalidateQueries({ queryKey: educationKeys.videos }),
    ]),
  });
};
