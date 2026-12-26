import { Button } from "@/components/ui/button";

export function LoadError({
  message,
  isRetrying,
  onRetry,
}: {
  message: string;
  isRetrying: boolean;
  onRetry: () => unknown;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-semantic-danger-border bg-semantic-danger-background p-3">
      <p role="alert" className="text-sm text-semantic-danger">
        {message}
      </p>
      <Button
        type="button"
        size="sm"
        variant="outline"
        disabled={isRetrying}
        onClick={() => onRetry()}
      >
        {isRetrying ? "Loading..." : "Try again"}
      </Button>
    </div>
  );
}
