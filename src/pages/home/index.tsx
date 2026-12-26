import { useEffect, useRef, useState } from "react";
import { AlertCircle } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";

import { useGetMe } from "@/api/auth/queries";
import { rememberDoor } from "@/components/front-door/door-position";
import HimtiDoor from "@/components/front-door/HimtiDoor";
import { useNotification } from "@/components/notification";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getAccessibleInternalRoutes, publicRoutes } from "@/config/routes";
import { authClient } from "@/utils/auth-client";
import { needsRegistrationCompletion } from "@/utils/registration-access";
import { signOut } from "@/utils/sign-out";

/** Falls back to the route's own description for a tool not listed here. */
const toolDescriptions: Record<string, string> = {
  "router-url-shortener": "Create and manage official HIMTI links.",
  "router-himti-kit": "Manage HIMTI KIT resources and software.",
  "router-batches": "Manage academic periods.",
  "router-certificate-generator": "Make certificates from a list of names.",
  "router-events": "Manage events, registrations and attendance.",
  "router-elections": "Set up and manage HIMTI elections.",
  "router-education": "Manage summaries, schedules, videos and course groups.",
  "router-rbac-permissions": "Manage the permissions that roles can have.",
  "router-rbac-roles": "Choose what each role can do.",
  "router-rbac-users": "Manage member accounts and their roles.",
};

const heroAction =
  "h-12 px-6 text-base focus-visible:ring-white focus-visible:ring-offset-brand-primary-2";
const heroPrimary = `${heroAction} bg-white text-brand-primary-1 hover:bg-brand-secondary-2 active:bg-brand-secondary-2 disabled:bg-white/15 disabled:text-white disabled:opacity-100`;

function HomePage() {
  const doorRef = useRef<SVGSVGElement>(null);
  const [searchParams] = useSearchParams();
  const { data: session, isPending } = authClient.useSession();
  const [hasChecked, setHasChecked] = useState(!isPending);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const notify = useNotification();
  const {
    data: me,
    isLoading: isMeLoading,
    isError: isMeError,
  } = useGetMe(!!session);

  // Returning to the tab checks again. Only the first check blocks the button.
  useEffect(() => {
    if (!isPending) setHasChecked(true);
  }, [isPending]);

  const isChecking = isPending && !hasChecked;
  const wasRefused = searchParams.get("warning") === "no-permissions" && !!session;
  const mustRegister = !!session && !!me && needsRegistrationCompletion(me);
  const myTools =
    session && me && !mustRegister
      ? getAccessibleInternalRoutes(me.permissions, me.roles)
      : [];
  const hasNoTools = !!session && !!me && !mustRegister && !myTools.length;
  const notice = hasNoTools
    ? "Your account is signed in, but it does not have permission to access any internal tools. Contact an administrator if this seems wrong."
    : wasRefused && !isMeLoading && !mustRegister
      ? "Your account cannot open that page. The other tools you have access to still work. Contact an administrator if this seems wrong."
      : "";

  const isLoadingTools = !!session && isMeLoading;
  const tools = session
    ? myTools
    : publicRoutes.filter((route) => route.isEnabled && route.isProtected && route.group);
  const firstName = session?.user.name?.trim().split(/\s+/)[0];

  const handleSignOut = async () => {
    setIsSigningOut(true);
    const error = await signOut();
    if (error) notify(error, "error");
    setIsSigningOut(false);
  };

  return (
    <div className="front-door flex min-h-screen flex-col overflow-x-clip bg-brand-primary-2 text-white">
      <header className="relative z-10 mx-auto flex min-h-16 w-full max-w-7xl items-center justify-between gap-4 px-5 sm:px-8 lg:min-h-20">
        <p className="text-sm leading-5">
          <span className="font-bold">HIMTI BINUS</span>
          <span className="block text-white/80">Internal Tools</span>
        </p>
        {session && (
          <Button
            type="button"
            variant="ghost"
            className="h-11 border border-white/50 text-white hover:bg-white/15 hover:text-white active:bg-white/20 focus-visible:ring-white focus-visible:ring-offset-brand-primary-2"
            onClick={handleSignOut}
            disabled={isSigningOut}
          >
            {isSigningOut ? "Logging out..." : "Log out"}
          </Button>
        )}
      </header>

      <main className="flex flex-1 flex-col">
        <section
          className={`relative flex flex-1 flex-col overflow-hidden ${
            session ? "lg:min-h-[26rem]" : "lg:min-h-[min(38rem,100svh-11rem)]"
          }`}
        >
          <div className="mx-auto grid w-full max-w-7xl flex-1 px-5 sm:px-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-12">
            <div className="relative z-10 min-w-0 pt-6 sm:pt-10 lg:self-center [@media(max-height:480px)]:pt-2 lg:py-10">
              <h1 className="max-w-2xl text-[2.25rem] font-bold leading-[1.08] tracking-[-0.03em] [overflow-wrap:anywhere] sm:text-5xl lg:text-[clamp(2.75rem,4.6vw,4rem)]">
                {session
                  ? `Welcome back${firstName ? `, ${firstName}` : ""}.`
                  : "Your way in to HIMTI’s internal tools."}
              </h1>

              {notice ? (
                <div
                  role="status"
                  className="mt-5 flex max-w-xl gap-3 rounded-lg border border-semantic-warning-border bg-semantic-warning-background px-4 py-3 text-sm leading-6 text-semantic-warning"
                >
                  <AlertCircle aria-hidden="true" className="mt-1 size-4 shrink-0" />
                  <p>{notice}</p>
                </div>
              ) : (
                <p className="mt-4 max-w-lg text-base leading-7 text-white/90 [overflow-wrap:anywhere] sm:mt-5 sm:text-lg sm:leading-8">
                  {!session
                    ? "HIMTI BINUS runs its links, events, elections and learning materials from here. Log in with your authorized HIMTI Google account."
                    : mustRegister
                      ? "Finish your HIMTI registration to open your tools."
                      : isMeError
                        ? "Your tools could not be loaded. Open your workspace to try again."
                        : `You are logged in${session.user.email ? ` as ${session.user.email}` : ""}.`}
                </p>
              )}

              <div className="mt-7 sm:mt-8">
                {isChecking ? (
                  <Button size="lg" className={heroPrimary} disabled>
                    Checking session...
                  </Button>
                ) : hasNoTools ? (
                  <Button asChild size="lg" className={heroPrimary}>
                    <a
                      href="https://wa.me/6285716303865"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Contact the administrator
                    </a>
                  </Button>
                ) : (
                  <Button asChild size="lg" className={heroPrimary}>
                    <Link
                      to="/login"
                      data-door-handle
                      onClick={() => rememberDoor(doorRef.current)}
                    >
                      {!session
                        ? "Log in"
                        : mustRegister
                          ? "Finish registration"
                          : "Open workspace"}
                    </Link>
                  </Button>
                )}
              </div>
            </div>

            <div className="pointer-events-none relative mx-auto mt-10 w-full max-w-[21rem] pb-10 lg:mt-0 lg:max-w-none lg:self-center lg:pb-12">
              <HimtiDoor
                ref={doorRef}
                data-himti-brand-target
                light={isChecking || hasNoTools ? "closed" : "open"}
                className={`mx-auto block aspect-square w-full overflow-visible ${
                  session ? "lg:max-w-[24rem]" : "lg:max-w-[min(34rem,100svh-14rem)]"
                }`}
              />
            </div>
          </div>
        </section>

        {(tools.length > 0 || isLoadingTools) && (
          <section
            aria-labelledby="tools-heading"
            aria-busy={isLoadingTools}
            className="relative bg-background text-foreground"
          >
            <div className="mx-auto w-full max-w-7xl px-5 py-8 sm:px-8 lg:py-10">
              <h2 id="tools-heading" className="text-2xl font-bold tracking-tight">
                {session ? "Your tools" : "What’s inside"}
              </h2>
              <ul className="mt-5 grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3">
                {isLoadingTools
                  ? [0, 1, 2].map((row) => (
                      <li key={row} className="border-t border-border py-4">
                        <Skeleton className="h-6 w-32 bg-border" />
                        <Skeleton className="mt-1 h-5 w-56 max-w-full bg-border" />
                      </li>
                    ))
                  : tools.map(({ key, title, description, path }) => (
                      <li
                        key={key}
                        className="relative border-t border-border py-4 [&:has(a:hover)]:border-primary"
                      >
                        <h3 className="font-semibold leading-6">
                          {session ? (
                            <Link
                              to={path}
                              className="rounded-sm text-primary underline-offset-4 after:absolute after:inset-0 hover:underline focus-visible:outline-none focus-visible:after:rounded-md focus-visible:after:ring-2 focus-visible:after:ring-ring"
                            >
                              {title}
                            </Link>
                          ) : (
                            title
                          )}
                        </h3>
                        <p className="mt-1 text-sm leading-5 text-muted-foreground">
                          {toolDescriptions[key] ?? description}
                        </p>
                      </li>
                    ))}
              </ul>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

export default HomePage;
