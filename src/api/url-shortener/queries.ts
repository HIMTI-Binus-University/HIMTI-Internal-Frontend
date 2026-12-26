import {
  useQuery,
  useMutation,
  useQueryClient,
  UseMutationOptions,
} from "@tanstack/react-query";
import { failWhenOffline } from "@/api/link-workspaces/queries";
import apiClient from "@/config/api-client";
import { Api } from "@/constants/api";
import { AxiosError } from "axios";
import type {
  UrlItem,
  CreateUrlPayload,
  UpdateUrlPayload,
  DeleteUrlPayload,
  UrlListParams,
  UrlListResponse,
} from "@/types/url-shortener";
import { Status } from "@/types/url-shortener";
import type { ApiEnvelope } from "@/types/link-workspace";

export const useGetUrlByShortCode = (shortCode: string) => {
  return useQuery({
    queryKey: ["url", shortCode],
    queryFn: () =>
      apiClient
        .get<UrlItem>(Api.urlLink.replace(":shortCode", shortCode))
        .then((res) => res.data),
    enabled: !!shortCode,
    retry: false,
  });
};

export const useGetUrlList = (params: UrlListParams = {}) => {
  const page = params.page ?? 1;
  const limit = params.limit ?? 10;
  const search = params.search?.trim() ?? "";
  const status = params.status ?? Status.ACTIVE;

  return useQuery({
    queryKey: ["urls", { page, limit, search, status }],
    queryFn: () =>
      apiClient
        .get<UrlListResponse>(Api.urlList, {
          params: {
            page,
            limit,
            status,
            ...(search ? { search } : {}),
          },
        })
        .then((res) => res.data),
    staleTime: 5 * 60 * 1000,
  });
};

export const useMutationCreateUrl = (
  options?: UseMutationOptions<UrlItem, AxiosError, CreateUrlPayload>,
) => {
  const queryClient = useQueryClient();

  return useMutation({
    ...failWhenOffline,
    mutationFn: (payload: CreateUrlPayload) =>
      apiClient
        .post<ApiEnvelope<UrlItem>>(Api.urlCreate, payload)
        .then((res) => res.data.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["urls"] });
    },
    ...options,
  });
};

export const useMutationUpdateUrl = (
  options?: UseMutationOptions<UrlItem, AxiosError, UpdateUrlPayload>,
) => {
  const queryClient = useQueryClient();

  return useMutation({
    ...failWhenOffline,
    mutationFn: (payload: UpdateUrlPayload) => {
      const { id, ...data } = payload;
      const finalPayload = {
        status: Status.ACTIVE,
        ...data,
      };
      return apiClient
        .put<ApiEnvelope<UrlItem>>(
          Api.urlUpdate.replace(":id", id),
          finalPayload,
        )
        .then((res) => res.data.data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["urls"] });
    },
    ...options,
  });
};

export const useMutationDeleteUrl = (
  options?: UseMutationOptions<UrlItem, AxiosError, DeleteUrlPayload>,
) => {
  const queryClient = useQueryClient();

  return useMutation({
    ...failWhenOffline,
    mutationFn: ({ id }: DeleteUrlPayload) =>
      apiClient
        .patch<ApiEnvelope<UrlItem>>(Api.urlDelete.replace(":id", id))
        .then((res) => res.data.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["urls"] });
    },
    ...options,
  });
};
