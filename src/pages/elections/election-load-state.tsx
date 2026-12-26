import type { UseQueryResult } from "@tanstack/react-query";

import { Container, ErrorState } from "@/components/Utils";
import type { Election } from "@/types/elections";

/** Shown by the election pages until the election itself is available. */
export function ElectionLoadState({
  query,
}: {
  query: UseQueryResult<Election>;
}) {
  if (query.isError)
    return (
      <Container padding="none">
        <ErrorState
          title="This election could not be loaded."
          description="It may have been removed, or the connection failed."
          isRetrying={query.isFetching}
          onRetry={() => void query.refetch()}
        />
      </Container>
    );
  return (
    <p role="status" className="py-10 text-center text-sm text-muted-foreground">
      Loading election...
    </p>
  );
}
