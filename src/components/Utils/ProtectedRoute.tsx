import { ReactNode, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { authClient } from "@/utils/auth-client";
import { HimtiPermission } from "@/types/route";
import { useGetMe } from "@/api/auth/queries";
import { needsRegistrationCompletion } from "@/utils/registration-access";
import AccountError from "@/components/Utils/AccountError";
import { backendMessage } from "@/components/notification";
import { AppLoading } from "@/components/app-motion";

interface ProtectedRouteProps {
  children: ReactNode;
  requiredPermission?: HimtiPermission;
  alternatePermissions?: readonly HimtiPermission[];
  allowedRoles?: string[];
}

const noAllowedRoles: string[] = [];

export const ProtectedRoute = ({
  children,
  requiredPermission,
  alternatePermissions,
  allowedRoles = noAllowedRoles,
}: ProtectedRouteProps) => {
  const {
    data: session,
    error: sessionError,
    isPending: isSessionPending,
    refetch: refetchSession,
  } = authClient.useSession();
  const navigate = useNavigate();
  const {
    data: meData,
    error: meError,
    isLoading: isMeLoading,
    isFetching: isMeFetching,
    refetch: refetchMe,
  } = useGetMe(!!session);

  const canAccess =
    !requiredPermission ||
    meData?.permissions.includes(requiredPermission) ||
    alternatePermissions?.some((permission) => meData?.permissions.includes(permission)) ||
    allowedRoles.some((role) => meData?.roles.includes(role));

  const isPending = isSessionPending || (!!session && isMeLoading);

  useEffect(() => {
    if (!isPending) {
      if (!session) {
        if (sessionError) return;
        navigate("/login", { replace: true });
      } else if (meData && needsRegistrationCompletion(meData)) {
        navigate("/complete-registration", { replace: true });
      } else if (
        meData && !canAccess
      ) {
        navigate("/?warning=no-permissions", { replace: true });
      }
    }
  }, [session, sessionError, isPending, navigate, canAccess, meData]);

  if (isPending) return <AppLoading label="Loading HIMTI Internal Tools" />;

  if (!session && sessionError) {
    return (
      <AccountError
        reason="We could not check whether you are signed in. Check your connection and try again."
        isRetrying={false}
        onRetry={() => void refetchSession()}
      />
    );
  }

  if (session && !meData) {
    return (
      <AccountError
        reason={backendMessage(
          meError,
          "Check your connection and try again. If it keeps happening, contact an administrator.",
        )}
        isRetrying={isMeFetching}
        onRetry={() => void refetchMe()}
      />
    );
  }

  // Render children jika lolos pengecekan
  const isAuthorized =
    session &&
    meData &&
    !needsRegistrationCompletion(meData) &&
    canAccess;

  return isAuthorized ? <>{children}</> : null;
};
