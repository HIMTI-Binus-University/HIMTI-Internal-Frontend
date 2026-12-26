import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import apiClient from "@/config/api-client";
import { Api } from "@/constants/api";
import type { components } from "@/generated/openapi";
import type { ApiDataResponse } from "@/types/batches";
import {
  BACKEND_ENUM_TO_MAJOR,
  MAJOR_TO_BACKEND_ENUM,
  type CreateHimtiKitAttendeeInput,
  type CreateHimtiKitResourceInput,
  type CreateHimtiKitSoftwareInput,
  type HimtiKitAttendee,
  type HimtiKitResource,
  type HimtiKitSoftware,
  type UpdateHimtiKitResourceInput,
  type UpdateHimtiKitSoftwareInput,
  type HimtiKitAppearanceConfig,
} from "@/types/himti-kit";

// ==========================================
// Backend response shapes
// ==========================================

interface BackendResource {
  id: string | number;
  title: string;
  description?: string | null;
  major?: string;
  majors?: string[];
  downloadUrl?: string;
  resourceUrl?: string;
  coverImageUrl?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

interface BackendSoftware {
  id: string | number;
  name: string;
  description: string;
  downloadUrl: string;
  coverImageUrl?: string | null;
  logoUrl?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

interface BackendAttendee {
  id: string | number;
  name: string;
  nim: string;
  createdAt?: string;
  updatedAt?: string;
}

interface BackendBulkImportResult {
  totalSubmitted: number;
  totalCreated: number;
  totalUpdated: number;
  totalDuplicatesInPayload: number;
}

export type HimtiKitBulkImportResult = components["schemas"]["HimtiKitBulkImportResult"];

type BackendAppearance = Partial<HimtiKitAppearanceConfig>;

// ==========================================
// Transformers & Payload Mappers
// ==========================================

export const toMajorLabels = (raw: string[]): string[] =>
  Array.from(new Set(raw.map((m) => BACKEND_ENUM_TO_MAJOR[m] || m)));

export const toBackendMajors = (labels: string[]): string[] =>
  Array.from(new Set(labels.map((m) => MAJOR_TO_BACKEND_ENUM[m] || m)));

export const transformBackendResource = (raw: BackendResource): HimtiKitResource => {
  const rawMajors =
    Array.isArray(raw.majors) && raw.majors.length > 0 ? raw.majors : raw.major ? [raw.major] : [];
  return {
    id: String(raw.id),
    title: raw.title,
    description: raw.description ?? null,
    majors: toMajorLabels(rawMajors),
    downloadUrl: raw.downloadUrl || raw.resourceUrl || "",
    resourceUrl: raw.downloadUrl || raw.resourceUrl || "",
    coverImageUrl: raw.coverImageUrl ?? null,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  };
};

export const transformResourceCreatePayload = (payload: CreateHimtiKitResourceInput) => {
  return {
    title: payload.title.trim(),
    description: payload.description?.trim() || undefined,
    majors: toBackendMajors(payload.majors),
    downloadUrl: payload.resourceUrl || payload.downloadUrl || "",
    coverImageUrl: payload.coverImageUrl?.trim() || null,
  };
};

export const transformResourceUpdatePayload = (payload: UpdateHimtiKitResourceInput) => {
  const result: Record<string, unknown> = {};
  if (payload.title !== undefined) result.title = payload.title.trim();
  if (payload.description !== undefined) {
    // An empty string clears the description; leaving it out would keep the old one.
    result.description = payload.description?.trim() ?? "";
  }
  if (payload.majors !== undefined) {
    result.majors = toBackendMajors(payload.majors);
  }
  if (payload.resourceUrl !== undefined || payload.downloadUrl !== undefined) {
    result.downloadUrl = payload.resourceUrl || payload.downloadUrl;
  }
  if (payload.coverImageUrl !== undefined) {
    result.coverImageUrl = payload.coverImageUrl?.trim() || null;
  }
  return result;
};

export const transformBackendSoftware = (raw: BackendSoftware): HimtiKitSoftware => ({
  id: String(raw.id),
  name: raw.name,
  description: raw.description,
  downloadUrl: raw.downloadUrl,
  logoUrl: raw.coverImageUrl || raw.logoUrl || null,
  coverImageUrl: raw.coverImageUrl || raw.logoUrl || null,
  createdAt: raw.createdAt,
  updatedAt: raw.updatedAt,
});

export const transformSoftwareCreatePayload = (payload: CreateHimtiKitSoftwareInput) => ({
  name: payload.name.trim(),
  description: payload.description.trim(),
  downloadUrl: payload.downloadUrl.trim(),
  coverImageUrl: payload.logoUrl?.trim() || payload.coverImageUrl?.trim() || null,
});

export const transformSoftwareUpdatePayload = (payload: UpdateHimtiKitSoftwareInput) => {
  const result: Record<string, unknown> = {};
  if (payload.name !== undefined) result.name = payload.name.trim();
  if (payload.description !== undefined) result.description = payload.description.trim();
  if (payload.downloadUrl !== undefined) result.downloadUrl = payload.downloadUrl.trim();
  if (payload.logoUrl !== undefined || payload.coverImageUrl !== undefined) {
    result.coverImageUrl = payload.logoUrl?.trim() || payload.coverImageUrl?.trim() || null;
  }
  return result;
};

export const transformBackendAttendee = (raw: BackendAttendee): HimtiKitAttendee => ({
  id: String(raw.id),
  name: raw.name,
  nim: raw.nim,
  createdAt: raw.createdAt,
  updatedAt: raw.updatedAt,
});

export const himtiKitQueryKeys = {
  resources: ["himti-kit-resources"] as const,
  softwares: ["himti-kit-softwares"] as const,
  attendees: ["himti-kit-attendees"] as const,
  appearance: ["himti-kit-appearance"] as const,
};

// Fail straight away when the browser is offline. By default React Query waits
// silently for the connection, which looks like a save that never ends.
const networkMode = "always" as const;

/** Runs a change and refreshes the list it belongs to. Failures reach the caller. */
const useKitMutation = <TInput, TResult>(
  queryKey: readonly string[],
  mutationFn: (input: TInput) => Promise<TResult>
) => {
  const queryClient = useQueryClient();
  return useMutation({
    networkMode,
    mutationFn,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
    },
  });
};

// ==========================================
// HIMTI KIT Resources (Learning Materials)
// ==========================================

export const useGetHimtiKitResources = () =>
  useQuery({
    networkMode,
    queryKey: himtiKitQueryKeys.resources,
    queryFn: async () => {
      const response = await apiClient.get<ApiDataResponse<BackendResource[]>>(Api.himtiKitResources);
      return response.data.data.map(transformBackendResource);
    },
  });

export const useCreateHimtiKitResource = () =>
  useKitMutation(himtiKitQueryKeys.resources, async (payload: CreateHimtiKitResourceInput) => {
    const response = await apiClient.post<ApiDataResponse<BackendResource>>(
      Api.himtiKitResources,
      transformResourceCreatePayload(payload)
    );
    return transformBackendResource(response.data.data);
  });

export const useUpdateHimtiKitResource = () =>
  useKitMutation(
    himtiKitQueryKeys.resources,
    async ({ id, ...payload }: UpdateHimtiKitResourceInput & { id: string }) => {
      const response = await apiClient.patch<ApiDataResponse<BackendResource>>(
        Api.himtiKitResource.replace(":id", id),
        transformResourceUpdatePayload(payload)
      );
      return transformBackendResource(response.data.data);
    }
  );

export const useDeleteHimtiKitResource = () =>
  useKitMutation(himtiKitQueryKeys.resources, async (id: string) => {
    await apiClient.delete(Api.himtiKitResource.replace(":id", id));
  });

export const useImportHimtiKitResources = () =>
  useKitMutation(himtiKitQueryKeys.resources, async (payload: CreateHimtiKitResourceInput[]) => {
    const response = await apiClient.post<ApiDataResponse<HimtiKitBulkImportResult>>(
      Api.himtiKitResourceBulk,
      { resources: payload.map(transformResourceCreatePayload) }
    );
    return response.data.data;
  });

// ==========================================
// HIMTI KIT Softwares (Software Directory)
// ==========================================

export const useGetHimtiKitSoftwares = () =>
  useQuery({
    networkMode,
    queryKey: himtiKitQueryKeys.softwares,
    queryFn: async () => {
      const response = await apiClient.get<ApiDataResponse<BackendSoftware[]>>(Api.himtiKitSoftwares);
      return response.data.data.map(transformBackendSoftware);
    },
  });

export const useCreateHimtiKitSoftware = () =>
  useKitMutation(himtiKitQueryKeys.softwares, async (payload: CreateHimtiKitSoftwareInput) => {
    const response = await apiClient.post<ApiDataResponse<BackendSoftware>>(
      Api.himtiKitSoftwares,
      transformSoftwareCreatePayload(payload)
    );
    return transformBackendSoftware(response.data.data);
  });

export const useUpdateHimtiKitSoftware = () =>
  useKitMutation(
    himtiKitQueryKeys.softwares,
    async ({ id, ...payload }: UpdateHimtiKitSoftwareInput & { id: string }) => {
      const response = await apiClient.patch<ApiDataResponse<BackendSoftware>>(
        Api.himtiKitSoftware.replace(":id", id),
        transformSoftwareUpdatePayload(payload)
      );
      return transformBackendSoftware(response.data.data);
    }
  );

export const useDeleteHimtiKitSoftware = () =>
  useKitMutation(himtiKitQueryKeys.softwares, async (id: string) => {
    await apiClient.delete(Api.himtiKitSoftware.replace(":id", id));
  });

export const useImportHimtiKitSoftwares = () =>
  useKitMutation(himtiKitQueryKeys.softwares, async (payload: CreateHimtiKitSoftwareInput[]) => {
    const response = await apiClient.post<ApiDataResponse<HimtiKitBulkImportResult>>(
      Api.himtiKitSoftwareBulk,
      { software: payload.map(transformSoftwareCreatePayload) }
    );
    return response.data.data;
  });

// ==========================================
// HIMTI KIT Attendees (TECHNO Access Gate)
// ==========================================

export const useGetHimtiKitAttendees = () =>
  useQuery({
    networkMode,
    queryKey: himtiKitQueryKeys.attendees,
    queryFn: async () => {
      const response = await apiClient.get<ApiDataResponse<BackendAttendee[]>>(Api.himtiKitAttendees);
      return response.data.data.map(transformBackendAttendee);
    },
  });

export const useAddHimtiKitAttendees = () =>
  useKitMutation(himtiKitQueryKeys.attendees, async (payload: CreateHimtiKitAttendeeInput[]) => {
    const response = await apiClient.post<ApiDataResponse<BackendBulkImportResult>>(
      Api.himtiKitAttendeeBulk,
      { attendees: payload.map((p) => ({ name: p.name.trim(), nim: p.nim.trim() })) }
    );
    return response.data.data;
  });

export const useDeleteHimtiKitAttendee = () =>
  useKitMutation(himtiKitQueryKeys.attendees, async (id: string) => {
    await apiClient.delete(Api.himtiKitAttendee.replace(":id", id));
  });

// ==========================================
// HIMTI KIT Appearance (Public Portal Branding)
// ==========================================

export const DEFAULT_APPEARANCE_CONFIG: HimtiKitAppearanceConfig = {
  backgroundUrl:
    "https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=1600&auto=format&fit=crop&q=80",
  primaryColor: "#0284c7",
  enableOverlay: true,
  overlayOpacity: 65,
  enableBlur: true,
  blurLevel: 4,
};

export const transformBackendAppearance = (raw?: BackendAppearance | null): HimtiKitAppearanceConfig => ({
  backgroundUrl:
    raw?.backgroundImageUrl || raw?.backgroundUrl || DEFAULT_APPEARANCE_CONFIG.backgroundUrl,
  primaryColor: raw?.accentColor || raw?.primaryColor || DEFAULT_APPEARANCE_CONFIG.primaryColor,
  enableOverlay: raw?.overlayEnabled ?? raw?.enableOverlay ?? true,
  overlayOpacity: raw?.overlayDarkness ?? raw?.overlayOpacity ?? 65,
  enableBlur: raw?.blurEnabled ?? raw?.enableBlur ?? true,
  blurLevel: raw?.blurIntensity ?? raw?.blurLevel ?? 4,
  updatedAt: raw?.updatedAt,
});

export const transformAppearancePayload = (payload: HimtiKitAppearanceConfig) => ({
  accentColor: payload.primaryColor,
  backgroundImageUrl: payload.backgroundUrl,
  overlayEnabled: payload.enableOverlay,
  overlayDarkness: Math.round(payload.overlayOpacity),
  blurEnabled: payload.enableBlur,
  blurIntensity: Math.round(payload.blurLevel),
});

export const useGetHimtiKitAppearance = () =>
  useQuery({
    networkMode,
    queryKey: himtiKitQueryKeys.appearance,
    queryFn: async () => {
      const response = await apiClient.get<ApiDataResponse<BackendAppearance>>(Api.himtiKitAppearance);
      return transformBackendAppearance(response.data.data);
    },
  });

const useAppearanceMutation = <TInput>(mutationFn: (input: TInput) => Promise<HimtiKitAppearanceConfig>) => {
  const queryClient = useQueryClient();
  return useMutation({
    networkMode,
    mutationFn,
    // The answer is the saved version, so show it without asking again.
    onSuccess: (saved) => queryClient.setQueryData(himtiKitQueryKeys.appearance, saved),
  });
};

export const useUpdateHimtiKitAppearance = () =>
  useAppearanceMutation(async (payload: HimtiKitAppearanceConfig) => {
    const response = await apiClient.patch<ApiDataResponse<BackendAppearance>>(
      Api.himtiKitAppearance,
      transformAppearancePayload(payload)
    );
    return transformBackendAppearance(response.data.data);
  });

export const useResetHimtiKitAppearance = () =>
  useAppearanceMutation(async () => {
    const response = await apiClient.post<ApiDataResponse<BackendAppearance>>(Api.himtiKitAppearanceReset);
    return transformBackendAppearance(response.data.data);
  });

/**
 * Earlier versions kept unsaved KIT changes in the browser and showed them as if
 * they were on the server. Remove those leftovers.
 */
export const clearLegacyKitStorage = () => {
  try {
    Object.keys(localStorage)
      .filter((key) => /^himti_kit_(mock|appearance_config)_/.test(key))
      .forEach((key) => localStorage.removeItem(key));
  } catch {
    // Storage can be blocked by the browser; then there is nothing to clear.
  }
};
