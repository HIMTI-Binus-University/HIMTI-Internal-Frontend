import { useEffect, useRef } from "react";
import { isAxiosError } from "axios";
import { useParams } from "react-router-dom";
import { useGetUrlByShortCode } from "@/api/url-shortener/queries";
import { runtimeConfig } from "@/config/runtime";
import { Button } from "@/components/ui/button";
import { gsap, useGSAP } from "@/lib/motion";
import { getSafeHttpUrl } from "@/utils/http-url";

type StatusCardProps = {
  title: string;
  description: string;
  children: React.ReactNode;
};

const StatusCard = ({ title, description, children }: StatusCardProps) => {
  return (
    <div className="w-full max-w-xl rounded-[32px] border border-semantic-border/70 bg-white px-8 py-10 shadow-xl shadow-black/5 max-md:px-6 max-md:py-8">
      <div className="flex flex-col items-center text-center">
        <div className="mb-8 flex items-center gap-4 rounded-2xl bg-brand-primary-1 px-6 py-4 text-white shadow-lg shadow-brand-primary-1/15 max-md:flex-col max-md:gap-3">
          <img
            data-himti-brand-target
            src="/logo-himti.png"
            width={68}
            height={68}
            alt=""
            className="shrink-0 brightness-0 invert"
          />
          <div className="flex flex-col items-start text-left leading-none max-md:items-center max-md:text-center">
            <span className="text-ds-h2 font-bold text-white">HIMTI</span>
            <span className="text-ds-h3 font-light text-white/80">
              Internal Tools
            </span>
          </div>
        </div>

        <div className="space-y-3">
          <h1 className="text-ds-h3 font-bold text-semantic-foreground max-md:text-ds-h4">
            {title}
          </h1>
          <p className="mx-auto max-w-md text-ds-p-ui text-semantic-foreground/60">
            {description}
          </p>
        </div>

        <div className="mt-8 w-full">{children}</div>
      </div>
    </div>
  );
};

const LoadingSpinner = () => {
  const spinnerRef = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.to(spinnerRef.current, {
        rotation: 360,
        duration: 0.9,
        ease: "none",
        repeat: -1,
      });
    });
    return () => media.revert();
  }, { scope: spinnerRef });

  return (
    <div className="mx-auto flex h-16 w-16 items-center justify-center">
      <div ref={spinnerRef} className="flex h-16 w-16 items-center justify-center rounded-full border-4 border-brand-primary-1/15 border-t-brand-primary-1">
        <div className="h-7 w-7 rounded-full bg-brand-primary-1/10" />
      </div>
    </div>
  );
};

type ErrorResponseBody = {
  msg?: string;
  message?: string;
};

const getBackendErrorInfo = (error: unknown) => {
  if (!isAxiosError(error)) {
    return {
      code: "UNKNOWN_ERROR",
      message: error instanceof Error ? error.message : "Something went wrong",
    };
  }

  const response = error.response;
  const responseData = response?.data as ErrorResponseBody | string | undefined;

  if (!response) {
    return {
      code: "NETWORK_ERROR",
      message: error.message || "The request could not reach the server.",
    };
  }

  const backendMessage =
    typeof responseData === "string"
      ? responseData
      : responseData?.msg || responseData?.message;

  return {
    code: response.status,
    message: backendMessage || error.message || "Request failed",
  };
};

const RedirectLoadingPage = () => {
  const { shortCode } = useParams<{ shortCode: string }>();
  const { data, error, isError, isFetching, refetch } = useGetUrlByShortCode(
    shortCode ?? "",
  );
  // Links saved before the server checked them may hold any kind of address.
  const targetUrl = getSafeHttpUrl(data?.originalUrl);

  useEffect(() => {
    if (!shortCode) {
      window.location.replace(runtimeConfig.ofogUrl);
      return;
    }

    if (!targetUrl) return;

    const timer = setTimeout(() => {
      window.location.href = targetUrl;
    }, 2000);

    return () => clearTimeout(timer);
  }, [targetUrl, shortCode]);

  if (!shortCode) {
    return (
      <div className="min-h-screen bg-semantic-background px-4 py-8">
        <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-6xl items-center justify-center">
          <StatusCard
            title="Redirecting..."
            description="Sending you to the HIMTI OFOG page."
          >
            <div className="space-y-6">
              <LoadingSpinner />

              <p className="text-ds-subtle text-semantic-foreground/45">
                No short code was provided, so we are taking you to the default
                destination.
              </p>
            </div>
          </StatusCard>
        </div>
      </div>
    );
  }

  if (isError) {
    const errorInfo = getBackendErrorInfo(error);

    return (
      <div className="min-h-screen bg-semantic-background px-4 py-8">
        <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-6xl items-center justify-center">
          <StatusCard
            title="Link Error"
            description="This short link could not be opened."
          >
            <div className="space-y-5">
              <div className="rounded-2xl border border-dashed border-semantic-border bg-semantic-muted/30 px-6 py-5">
                <p className="mb-3 text-center text-ds-very-small font-semibold uppercase tracking-widest text-semantic-foreground/40">
                  Error Code
                </p>
                <h1 className="break-all text-center font-mono text-5xl font-bold leading-tight text-semantic-foreground/70 max-md:text-3xl">
                  {errorInfo.code}
                </h1>
              </div>
              <p className="break-words text-ds-subtle text-semantic-foreground/60">
                {errorInfo.message}
              </p>
              <Button
                type="button"
                onClick={() => refetch()}
                disabled={isFetching}
                className="w-full"
              >
                {isFetching ? "Retrying..." : "Retry"}
              </Button>
            </div>
          </StatusCard>
        </div>
      </div>
    );
  }

  if (data && !targetUrl) {
    return (
      <div className="min-h-screen bg-semantic-background px-4 py-8">
        <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-6xl items-center justify-center">
          <StatusCard
            title="Link Error"
            description="This short link could not be opened."
          >
            <p className="text-ds-subtle text-semantic-foreground/60">
              It does not lead to a valid web address. Ask the person who shared
              it for a new link.
            </p>
          </StatusCard>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-semantic-background px-4 py-8">
      <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-6xl items-center justify-center">
        <StatusCard
          title="Redirecting..."
          description="Taking you to your destination in just a moment."
        >
          <div className="space-y-6">
            <LoadingSpinner />

            <div className="space-y-2">
                <p className="text-ds-subtle text-semantic-foreground/45">
                  Preparing the redirect and checking the target link.
                </p>
            </div>
          </div>
        </StatusCard>
      </div>
    </div>
  );
};

export default RedirectLoadingPage;
