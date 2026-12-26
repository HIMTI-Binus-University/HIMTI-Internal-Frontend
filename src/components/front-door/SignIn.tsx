import { useEffect, useState } from "react";
import { AlertCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import apiClient from "@/config/api-client";
import { authClient } from "@/utils/auth-client";

import { adminContact } from "./admin-contact";

function GoogleMark() {
  return (
    <svg viewBox="-4 -4 32 32" aria-hidden="true" className="!size-7 rounded-md bg-white">
      <path
        fill="#4285F4"
        d="M21.6 12.2c0-.7-.1-1.4-.2-2H12v3.9h5.4a4.6 4.6 0 0 1-2 3v2.5h3.3c1.9-1.8 2.9-4.4 2.9-7.4Z"
      />
      <path
        fill="#34A853"
        d="M12 22c2.7 0 5-.9 6.7-2.4l-3.3-2.5c-.9.6-2 1-3.4 1a5.9 5.9 0 0 1-5.5-4.1H3.1v2.6A10 10 0 0 0 12 22Z"
      />
      <path
        fill="#FBBC05"
        d="M6.5 14a6 6 0 0 1 0-3.9V7.4H3.1a10 10 0 0 0 0 9.2L6.5 14Z"
      />
      <path
        fill="#EA4335"
        d="M12 5.9c1.6 0 3 .5 4.1 1.6L19 4.7A9.7 9.7 0 0 0 3.1 7.4l3.4 2.7A5.9 5.9 0 0 1 12 5.9Z"
      />
    </svg>
  );
}

const action = "h-12 w-full gap-3 text-base";
/** Keeps a disabled button readable while its text reports progress. */
const progressAction = `${action} disabled:border-transparent disabled:bg-primary/10 disabled:text-primary disabled:opacity-100`;

interface SignInProps {
  /** What the page is waiting for. Blocks the buttons. */
  waitingFor?: string;
  /** A problem found by the page, shown when signing in reports none. */
  problem?: string;
  retry?: { isRetrying: boolean; onRetry: () => void };
}

/** Google login, and the development login when the backend allows it. */
const SignIn = ({ waitingFor = "", problem = "", retry }: SignInProps) => {
  const [signingInWith, setSigningInWith] = useState<"google" | "dev" | null>(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [devLoginEnabled, setDevLoginEnabled] = useState(false);

  useEffect(() => {
    let active = true;
    void apiClient
      .get<{ enabled: boolean }>("/api/auth/dev-login")
      .then(({ data }) => {
        if (active) setDevLoginEnabled(data.enabled === true);
      })
      .catch(() => {
        if (active) setDevLoginEnabled(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleDevLogin = async () => {
    setSigningInWith("dev");
    setErrorMessage("");
    try {
      await apiClient.post(
        "/api/auth/dev-login",
        {},
        { withCredentials: true },
      );
      await authClient.getSession({ query: { disableCookieCache: true } });
      window.location.assign("/login");
    } catch {
      setErrorMessage("Development sign-in failed. Please try again.");
      setSigningInWith(null);
    }
  };

  const handleGoogleLogin = async () => {
    if (signingInWith) return;
    setSigningInWith("google");
    setErrorMessage("");

    try {
      await authClient.signIn.social(
        {
          provider: "google",
          callbackURL: `${window.location.origin}/login`,
          errorCallbackURL: `${window.location.origin}/auth/error`,
        },
        {
          onError: (ctx) => {
            setErrorMessage(ctx.error.message);
            setSigningInWith(null);
          },
        },
      );
    } catch {
      setErrorMessage("Could not start sign-in. Please try again.");
      setSigningInWith(null);
    }
  };

  const progress =
    waitingFor ||
    (signingInWith === "google"
      ? "Opening Google..."
      : signingInWith === "dev"
        ? "Signing in..."
        : "");
  const notice = errorMessage || problem;

  return (
    <>
      {notice && (
        <div
          role="alert"
          className="mt-5 flex gap-3 rounded-lg border border-semantic-danger-border bg-semantic-danger-background px-4 py-3 text-left text-sm leading-6 text-semantic-danger"
        >
          <AlertCircle aria-hidden="true" className="mt-1 size-4 shrink-0" />
          <p className="min-w-0 [overflow-wrap:anywhere]">{notice}</p>
        </div>
      )}

      <div className="mt-6 grid gap-3 lg:mt-8">
        {retry && (
          <Button
            type="button"
            className={progressAction}
            onClick={retry.onRetry}
            disabled={retry.isRetrying}
          >
            {retry.isRetrying ? "Trying again..." : "Try again"}
          </Button>
        )}
        <Button
          type="button"
          variant={retry ? "outline" : "default"}
          className={signingInWith === "dev" ? action : progressAction}
          onClick={() => void handleGoogleLogin()}
          disabled={!!progress}
        >
          {progress && signingInWith !== "dev" ? (
            progress
          ) : (
            <>
              <GoogleMark />
              Continue with Google
            </>
          )}
        </Button>
        {devLoginEnabled && (
          <Button
            type="button"
            variant="outline"
            className={signingInWith === "dev" ? progressAction : action}
            onClick={() => void handleDevLogin()}
            disabled={!!progress}
          >
            {signingInWith === "dev" ? progress : "Development System login"}
          </Button>
        )}
      </div>
      <p role="status" className="sr-only">
        {progress}
      </p>

      <p className="mt-3 text-sm leading-6 text-muted-foreground">
        Having trouble?{" "}
        <a
          {...adminContact}
          className="inline-block rounded-sm py-2.5 font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Contact the administrator
        </a>
      </p>
    </>
  );
};

export default SignIn;
