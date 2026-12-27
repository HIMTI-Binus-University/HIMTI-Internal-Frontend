import { useEffect } from "react";
import { useNavigate } from "react-router-dom";

import { useGetMe } from "@/api/auth/queries";
import SignIn from "@/components/front-door/SignIn";
import { useFirstCheck } from "@/components/front-door/use-first-check";
import WelcomeLayout from "@/components/front-door/WelcomeLayout";
import { backendMessage } from "@/components/notification";
import { getFirstAccessibleInternalRoute } from "@/config/routes";
import { authClient } from "@/utils/auth-client";
import { needsRegistrationCompletion } from "@/utils/registration-access";

export const LoginPage = () => {
  const navigate = useNavigate();
  const { data: session, error: sessionError, isPending } = authClient.useSession();
  const {
    data: meData,
    error: meError,
    isLoading: isMeLoading,
    isFetching: isMeFetching,
    refetch: refetchMe,
  } = useGetMe(!!session);
  const isChecking = useFirstCheck(isPending);

  useEffect(() => {
    if (!session || isMeLoading || !meData) return;

    if (needsRegistrationCompletion(meData)) {
      navigate("/complete-registration", { replace: true });
      return;
    }

    const firstRoute = getFirstAccessibleInternalRoute(
      meData.permissions,
      meData.roles,
    );
    navigate(firstRoute?.path ?? "/?warning=no-permissions", { replace: true });
  }, [isMeLoading, meData, navigate, session]);

  const accountFailed = !!session && !meData && !isMeLoading;
  const problem = accountFailed
    ? `You are signed in, but your account could not be loaded. ${backendMessage(
        meError,
        "Check your connection and try again.",
      )}`
    : !session && sessionError
      ? "We could not reach the sign-in service. Check your connection and try again."
      : "";

  return (
    <WelcomeLayout title="Welcome to HIMTI Internal Tools">
      <p className="mt-3 text-base leading-7 text-muted-foreground lg:mt-5 lg:text-lg">
        Log in with your authorized HIMTI Google account.
      </p>
      <SignIn
        waitingFor={
          isChecking
            ? "Checking session..."
            : session && isMeLoading
              ? "Opening your workspace..."
              : ""
        }
        problem={problem}
        retry={
          accountFailed
            ? { isRetrying: isMeFetching, onRetry: () => void refetchMe() }
            : undefined
        }
      />
    </WelcomeLayout>
  );
};

export default LoginPage;
