import { useEffect, useRef, useState } from "react";
import { AlertCircle, ArrowLeft } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";

import apiClient from "@/config/api-client";
import { useGetMe } from "@/api/auth/queries";
import { recentDoor } from "@/components/front-door/door-position";
import HimtiDoor from "@/components/front-door/HimtiDoor";
import { backendMessage } from "@/components/notification";
import { Button } from "@/components/ui/button";
import { gsap, useGSAP } from "@/lib/motion";
import { getFirstAccessibleInternalRoute } from "@/config/routes";
import { authClient } from "@/utils/auth-client";
import { needsRegistrationCompletion } from "@/utils/registration-access";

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

export const LoginPage = () => {
  const doorRef = useRef<HTMLDivElement>(null);
  const cubeRef = useRef<SVGSVGElement>(null);
  const navigate = useNavigate();
  const { data: session, error: sessionError, isPending } = authClient.useSession();
  const {
    data: meData,
    error: meError,
    isLoading: isMeLoading,
    isFetching: isMeFetching,
    refetch: refetchMe,
  } = useGetMe(!!session);
  const [hasChecked, setHasChecked] = useState(!isPending);
  const [signingInWith, setSigningInWith] = useState<"google" | "dev" | null>(null);
  const isLoading = signingInWith !== null;
  const [errorMessage, setErrorMessage] = useState("");
  const [devLoginEnabled, setDevLoginEnabled] = useState(false);

  // Returning to the tab checks again. Only the first check blocks the button.
  useEffect(() => {
    if (!isPending) setHasChecked(true);
  }, [isPending]);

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
      window.location.reload();
    } catch {
      setErrorMessage("Development sign-in failed. Please try again.");
      setSigningInWith(null);
    }
  };

  // Coming from home, the cube grows until its doorway is the login panel.
  useGSAP(() => {
    const from = recentDoor();
    const door = doorRef.current;
    const cube = cubeRef.current?.getBoundingClientRect();
    if (!from?.width || !door || !cube?.width) return;

    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      const scale = from.width / cube.width;
      const box = door.getBoundingClientRect();
      gsap.from(door, {
        x: from.left + (box.left - cube.left) * scale - box.left,
        y: from.top + (box.top - cube.top) * scale - box.top,
        scale,
        transformOrigin: "0 0",
        duration: 0.7,
        ease: "power3.inOut",
        clearProps: "transform",
      });
      gsap.from("[data-login-content]", {
        opacity: 0,
        duration: 0.25,
        delay: 0.5,
        clearProps: "opacity",
      });
    });
    return () => media.revert();
  }, { scope: doorRef });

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

  const handleGoogleLogin = async () => {
    if (isLoading) return;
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

  const accountFailed = !!session && !meData && !isMeLoading;
  const isOpening = !!session && isMeLoading;
  const isChecking = isPending && !hasChecked;
  const isBusy = isChecking || isOpening || isLoading;
  const progress = isChecking
    ? "Checking session..."
    : isOpening
      ? "Opening your workspace..."
      : signingInWith === "google"
        ? "Opening Google..."
        : signingInWith === "dev"
          ? "Signing in..."
          : "";
  const notice =
    errorMessage ||
    (accountFailed
      ? `You are signed in, but your account could not be loaded. ${backendMessage(
          meError,
          "Check your connection and try again.",
        )}`
      : !session && sessionError
        ? "We could not reach the sign-in service. Check your connection and try again."
        : "");

  return (
    <div className="relative flex min-h-screen flex-col overflow-x-clip bg-brand-primary-2">
      <Link
        to="/"
        className="absolute left-3 top-1 z-20 inline-flex min-h-11 items-center gap-2 rounded-lg px-2 text-sm font-semibold text-white underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white sm:left-6 sm:top-4"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        Back to home
      </Link>

      <main className="flex flex-1 flex-col items-center overflow-clip pt-[clamp(3rem,13svh,18rem)]">
        <div ref={doorRef} className="login-door relative flex flex-1 flex-col">
          <HimtiDoor ref={cubeRef} light="open" className="login-door-cube" />

          <div className="login-door-panel relative flex-1 bg-background text-foreground">
            <div
              data-login-content
              className="flex flex-col items-center px-5 pb-10 pt-11 text-center sm:px-10 sm:pt-14"
            >
              <img
                data-himti-brand-target
                data-busy={isBusy}
                src="/logo-himti.png"
                alt=""
                className="login-door-mark size-14 object-contain sm:size-16"
              />
              <h1 className="mt-5 text-[1.75rem] font-bold leading-[1.15] tracking-[-0.025em] sm:mt-6 sm:text-[2rem]">
                Log in to HIMTI Internal Tools
              </h1>
              <p className="mt-3 text-base leading-6 text-muted-foreground">
                Use your authorized HIMTI Google account.
              </p>

              {notice && (
                <div
                  role="alert"
                  className="mt-6 flex w-full gap-3 rounded-lg border border-semantic-danger-border bg-semantic-danger-background px-4 py-3 text-left text-sm leading-6 text-semantic-danger"
                >
                  <AlertCircle aria-hidden="true" className="mt-1 size-4 shrink-0" />
                  <p className="min-w-0 [overflow-wrap:anywhere]">{notice}</p>
                </div>
              )}

              <div className="mt-7 grid w-full gap-3">
                {accountFailed && (
                  <Button
                    type="button"
                    className={progressAction}
                    onClick={() => void refetchMe()}
                    disabled={isMeFetching}
                  >
                    {isMeFetching ? "Trying again..." : "Try again"}
                  </Button>
                )}
                <Button
                  type="button"
                  variant={accountFailed ? "outline" : "default"}
                  className={signingInWith === "dev" ? action : progressAction}
                  onClick={handleGoogleLogin}
                  disabled={isBusy}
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
                    disabled={isBusy}
                  >
                    {signingInWith === "dev" ? progress : "Development System login"}
                  </Button>
                )}
              </div>
              <p role="status" className="sr-only">
                {progress}
              </p>

              <p className="mt-6 text-sm leading-6 text-muted-foreground">
                Having trouble?{" "}
                <a
                  href="https://wa.me/6285716303865"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block rounded-sm py-2.5 font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  Contact the administrator
                </a>
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default LoginPage;
