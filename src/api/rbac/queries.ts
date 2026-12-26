import {
  keepPreviousData,
  useQuery,
  useMutation,
  useQueryClient,
  UseMutationOptions,
} from "@tanstack/react-query";
import apiClient from "@/config/api-client";
import { Api } from "@/constants/api";
import { AxiosError } from "axios";
import type {
  Permission,
  Role,
  RbacUserListParams,
  RbacUserListResponse,
  UpdatePermissionPayload,
  UpdateRolePayload,
  DeletePermissionPayload,
  DeleteRolePayload,
  AssignRolePermissionPayload,
  AssignUserRolePayload,
  RbacUserDetail,
  UpdateUserPayload,
  RbacUserSummary,
  RegistrationOptions,
  RbacUserUpdateResult,
} from "@/types/rbac";

// ─── Permissions ─────────────────────────────────────────────────────────────

type PermissionListResponse = {
  msg: string;
  data: Permission[];
  meta: {
    page: number;
    limit: number;
    totalRecords: number;
    totalPages: number;
  };
};

export const getAllPermissions = async () => {
  const firstPage = await apiClient.get<PermissionListResponse>(
    Api.permissionList,
    { params: { page: 1, limit: 100, status: "ACTIVE" } },
  );
  const { data, meta } = firstPage.data;
  if (meta.totalPages <= 1) return data;

  const remainingPages = await Promise.all(
    Array.from({ length: meta.totalPages - 1 }, (_, index) =>
      apiClient
        .get<PermissionListResponse>(Api.permissionList, {
          params: { page: index + 2, limit: 100, status: "ACTIVE" },
        })
        .then((response) => response.data.data),
    ),
  );
  return data.concat(...remainingPages);
};

export const useGetPermissions = () => {
  return useQuery({
    queryKey: ["permissions"],
    queryFn: getAllPermissions,
    staleTime: 5 * 60 * 1000,
  });
};

export const useMutationCreatePermission = (
  options?: UseMutationOptions<Permission, AxiosError, { name: string }>,
) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: { name: string }) =>
      apiClient
        .post<Permission>(Api.permissionCreate, payload)
        .then((res) => res.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["permissions"] });
    },
    ...options,
  });
};

export const useMutationUpdatePermission = (
  options?: UseMutationOptions<Permission, AxiosError, UpdatePermissionPayload>,
) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, ...data }: UpdatePermissionPayload) =>
      apiClient
        .patch<Permission>(Api.permissionUpdate.replace(":id", id), data)
        .then((res) => res.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["permissions"] });
    },
    ...options,
  });
};

export const useMutationDeletePermission = (
  options?: UseMutationOptions<Permission, AxiosError, DeletePermissionPayload>,
) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id }: DeletePermissionPayload) =>
      apiClient
        .patch<Permission>(Api.permissionDelete.replace(":id", id))
        .then((res) => res.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["permissions"] });
      queryClient.invalidateQueries({ queryKey: ["roles"] });
    },
    ...options,
  });
};

// ─── Roles ────────────────────────────────────────────────────────────────────

type RoleListResponse = {
  msg: string;
  data: Role[];
  meta: {
    page: number;
    limit: number;
    totalRecords: number;
    totalPages: number;
  };
};

export const getAllRoles = async () => {
  const firstPage = await apiClient.get<RoleListResponse>(Api.roleList, {
    params: { page: 1, limit: 100, status: "ACTIVE" },
  });
  const { data, meta } = firstPage.data;
  if (meta.totalPages <= 1) return data;

  const remainingPages = await Promise.all(
    Array.from({ length: meta.totalPages - 1 }, (_, index) =>
      apiClient
        .get<RoleListResponse>(Api.roleList, {
          params: { page: index + 2, limit: 100, status: "ACTIVE" },
        })
        .then((response) => response.data.data),
    ),
  );
  return data.concat(...remainingPages);
};

export const useGetRoles = (enabled = true) => {
  return useQuery({
    queryKey: ["roles"],
    queryFn: getAllRoles,
    staleTime: 5 * 60 * 1000,
    enabled,
  });
};

export const useMutationCreateRole = (
  options?: UseMutationOptions<Role, AxiosError, { roleName: string }>,
) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: { roleName: string }) =>
      apiClient.post<Role>(Api.roleCreate, payload).then((res) => res.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["roles"] });
    },
    ...options,
  });
};

export const useMutationUpdateRole = (
  options?: UseMutationOptions<Role, AxiosError, UpdateRolePayload>,
) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, ...data }: UpdateRolePayload) =>
      apiClient
        .patch<Role>(Api.roleUpdate.replace(":id", id), data)
        .then((res) => res.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["roles"] });
    },
    ...options,
  });
};

export const useMutationDeleteRole = (
  options?: UseMutationOptions<Role, AxiosError, DeleteRolePayload>,
) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id }: DeleteRolePayload) =>
      apiClient
        .patch<Role>(Api.roleDelete.replace(":id", id))
        .then((res) => res.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["roles"] });
      queryClient.invalidateQueries({ queryKey: ["rbac-users"] });
    },
    ...options,
  });
};

export type RolePermissionChange = { permission: Permission; assign: boolean };

/**
 * The backend changes one permission per request, so some can fail while
 * others are saved. Resolves with both lists instead of rejecting.
 */
export const saveRolePermissions = async (
  roleId: string,
  changes: RolePermissionChange[],
) => {
  const results = await Promise.allSettled(
    changes.map(({ permission, assign }) => {
      const payload: AssignRolePermissionPayload = {
        roleId,
        permissionId: permission.id,
      };
      return assign
        ? apiClient.post(Api.roleAssignPermission, payload)
        : apiClient.delete(Api.roleRemovePermission, { data: payload });
    }),
  );
  const saved: RolePermissionChange[] = [];
  const failed: (RolePermissionChange & { error: unknown })[] = [];
  results.forEach((result, index) => {
    if (result.status === "fulfilled") saved.push(changes[index]);
    else failed.push({ ...changes[index], error: result.reason });
  });
  return { saved, failed };
};

export const useSaveRolePermissions = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      roleId,
      changes,
    }: {
      roleId: string;
      changes: RolePermissionChange[];
    }) => saveRolePermissions(roleId, changes),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["roles"] }),
  });
};

// ─── Users ────────────────────────────────────────────────────────────────────

export const useGetUsers = (
  params: RbacUserListParams = {},
  enabled: boolean = true,
  options: { keepPrevious?: boolean } = {},
) => {
  const cleanParams = cleanUserListParams(params);

  return useQuery({
    queryKey: ["rbac-users", cleanParams],
    queryFn: () =>
      apiClient
        .get<RbacUserListResponse>(Api.userList, { params: cleanParams })
        .then((res) => res.data),
    staleTime: 5 * 60 * 1000,
    enabled,
    placeholderData: options.keepPrevious ? keepPreviousData : undefined,
  });
};

export const useGetUserSummary = (params: RbacUserListParams = {}) => {
  const cleanParams = cleanUserListParams(params);

  return useQuery({
    queryKey: ["rbac-users-summary", cleanParams],
    queryFn: () =>
      apiClient
        .get<{ data: RbacUserSummary }>(Api.userSummary, {
          params: cleanParams,
        })
        .then((res) => res.data.data),
  });
};

export const exportUsers = (params: RbacUserListParams) =>
  apiClient.get<Blob>(Api.userExport, {
    params: cleanUserListParams(params),
    responseType: "blob",
  });

export const useGetRegistrationOptions = () =>
  useQuery({
    queryKey: ["registration-options"],
    queryFn: () =>
      apiClient
        .get<{ data: RegistrationOptions }>(Api.userRegistrationOptions)
        .then((res) => res.data.data),
    staleTime: 5 * 60 * 1000,
  });

export const useGetUser = (id: string) =>
  useQuery({
    queryKey: ["rbac-users", id],
    queryFn: () =>
      apiClient
        .get<{ data: RbacUserDetail }>(Api.userDetail.replace(":id", id))
        .then((res) => res.data.data),
    enabled: !!id,
  });

export const useUpdateUser = (id: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpdateUserPayload) =>
      apiClient
        .patch<{ data: RbacUserUpdateResult }>(
          Api.userDetail.replace(":id", id),
          payload,
        )
        .then((res) => res.data.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["rbac-users"] });
      queryClient.invalidateQueries({ queryKey: ["rbac-users-summary"] });
    },
  });
};

export const useResendUserVerification = (id: string) =>
  useMutation({
    mutationFn: () =>
      apiClient
        .post(Api.userResendVerification.replace(":id", id))
        .then((res) => res.data),
  });

export const useMutationAssignUserRole = (
  options?: UseMutationOptions<unknown, AxiosError, AssignUserRolePayload>,
) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: AssignUserRolePayload) =>
      apiClient.post(Api.userAssignRole, payload).then((res) => res.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["rbac-users"] });
    },
    ...options,
  });
};

export const cleanUserListParams = (params: RbacUserListParams) =>
  Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== "" && value != null),
  ) as RbacUserListParams;

export const useMutationRemoveUserRole = (
  options?: UseMutationOptions<unknown, AxiosError, AssignUserRolePayload>,
) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: AssignUserRolePayload) =>
      apiClient
        .delete(Api.userRemoveRole, { data: payload })
        .then((res) => res.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["rbac-users"] });
    },
    ...options,
  });
};
