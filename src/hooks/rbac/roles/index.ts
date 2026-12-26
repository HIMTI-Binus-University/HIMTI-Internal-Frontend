import {
  useMutationCreateRole,
  useMutationDeleteRole,
  useMutationUpdateRole,
} from "@/api/rbac/queries";

export const useCreateRole = () => {
  return useMutationCreateRole({
    onError: (error) => {
      console.error("Error (useCreateRole):", error);
    },
  });
};

export const useUpdateRole = () => {
  return useMutationUpdateRole({
    onError: (error) => {
      console.error("Error (useUpdateRole):", error);
    },
  });
};

export const useDeleteRole = () => {
  return useMutationDeleteRole({
    onError: (error) => {
      console.error("Error (useDeleteRole):", error);
    },
  });
};
