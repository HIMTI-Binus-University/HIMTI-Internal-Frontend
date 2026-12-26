import { useState } from "react";
import { AlertCircle } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";

import { useGetMe } from "@/api/auth/queries";
import { adminContact } from "@/components/front-door/admin-contact";
import SignIn from "@/components/front-door/SignIn";
import { useFirstCheck } from "@/components/front-door/use-first-check";
import WelcomeLayout from "@/components/front-door/WelcomeLayout";
import { useNotification } from "@/components/notification";
import { Button } from "@/components/ui/button";
import { getFirstAccessibleInternalRoute } from "@/config/routes";
import { authClient } from "@/utils/auth-client";
import { needsRegistrationCompletion } from "@/utils/registration-access";
import { signOut } from "@/utils/sign-out";

const text = "mt-3 text-base leading-7 text-muted-foreground lg:mt-5 lg:text-lg";
const actions = "mt-6 grid gap-3 lg:mt-8";
const action = "h-12 w-full text-base";

function HomePage() {
  const [searchParams] = useSearchParams();
  const { data: session, error: sessionError, isPending } = authClient.useSession();
  const isChecking = useFirstCheck(isPending);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const notify = useNotification();
  const {
    data: me,
    isLoading: isMeLoading,
    isFetching: isMeFetching,
    refetch: refetchMe,
  } = useGetMe(!!session);

  const handleSignOut = async () => {
    setIsSigningOut(true);
    const error = await signOut();
    if (error) notify(error, "error");
    setIsSigningOut(false);
  };

  if (!session) {
    return (
      <WelcomeLayout title="Welcome to HIMTI Internal Tools">
        <p className={text}>Log in with your authorized HIMTI Google account.</p>
        <SignIn
          waitingFor={isChecking ? "Checking session..." : ""}
          problem={
            sessionError
              ? "We could not reach the sign-in service. Check your connection and try again."
              : ""
          }
        />
      </WelcomeLayout>
    );
  }

  const mustRegister = !!me && needsRegistrationCompletion(me);
  const hasNoTools =
    !!me &&
    !mustRegister &&
    !getFirstAccessibleInternalRoute(me.permissions, me.roles);
  const wasRefused =
    searchParams.get("warning") === "no-permissions" &&
    !isMeLoading &&
    !mustRegister &&
    !hasNoTools;
  const firstName = session.user.name?.trim().split(/\s+/)[0];

  return (
    <WelcomeLayout
      title={firstName ? `Welcome, ${firstName}` : "Welcome to HIMTI Internal Tools"}
      action={
        <Button
          type="button"
          variant="outline"
          onClick={() => void handleSignOut()}
          disabled={isSigningOut}
        >
          {isSigningOut ? "Logging out..." : "Log out"}
        </Button>
      }
    >
      {wasRefused && (
        <div
          role="status"
          className="mt-5 flex gap-3 rounded-lg border border-semantic-warning-border bg-semantic-warning-background px-4 py-3 text-left text-sm leading-6 text-semantic-warning"
        >
          <AlertCircle aria-hidden="true" className="mt-1 size-4 shrink-0" />
          <p>
            Your account cannot open that page. The other tools you have access
            to still work. Contact an administrator if this seems wrong.
          </p>
        </div>
      )}

      {hasNoTools ? (
        <>
          <p role="status" className={text}>
            Your account does not have access to any internal tools yet. Ask an
            administrator to give you a role.
          </p>
          <div className={actions}>
            <Button asChild className={action}>
              <a {...adminContact}>Contact the administrator</a>
            </Button>
            <Button
              type="button"
              variant="outline"
              className={action}
              onClick={() => void refetchMe()}
              disabled={isMeFetching}
            >
              {isMeFetching ? "Checking..." : "Check again"}
            </Button>
          </div>
        </>
      ) : (
        <>
          {!wasRefused && (
            <p className={text}>
              {mustRegister
                ? "Finish your HIMTI registration to get into Internal Tools."
                : isMeLoading
                  ? "You are logged in."
                  : "You are logged in. Open your workspace to continue."}
            </p>
          )}
          <div className={actions}>
            {isMeLoading ? (
              <Button
                className={`${action} disabled:bg-primary/10 disabled:text-primary disabled:opacity-100`}
                disabled
              >
                Checking your access...
              </Button>
            ) : (
              <Button asChild className={action}>
                <Link to="/login">
                  {mustRegister ? "Finish registration" : "Open workspace"}
                </Link>
              </Button>
            )}
          </div>
        </>
      )}

      {session.user.email && (
        <p className="mt-5 text-sm leading-6 text-muted-foreground [overflow-wrap:anywhere]">
          Logged in as {session.user.email}
        </p>
      )}
    </WelcomeLayout>
  );
}

export default HomePage;
