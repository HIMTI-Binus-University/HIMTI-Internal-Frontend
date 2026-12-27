import {
  ChevronLeft,
  ChevronRight,
  Search,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type SearchFieldProps = {
  id: string;
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  className?: string;
};

const SearchField = ({
  id,
  label,
  placeholder,
  value,
  onChange,
  className,
}: SearchFieldProps) => (
  <div className={className ?? "relative mb-5 w-full"}>
    <label className="sr-only" htmlFor={id}>
      {label}
    </label>
    <Search
      aria-hidden="true"
      className="absolute left-3 top-1/2 h-[18px] w-[18px] -translate-y-1/2 stroke-[1.75] text-muted-foreground"
    />
    <Input
      id={id}
      type="text"
      placeholder={placeholder}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className="pl-10"
    />
  </div>
);

type EmptyStateProps = {
  icon: LucideIcon;
  title: string;
  description?: string;
};

const EmptyState = ({ icon: Icon, title, description }: EmptyStateProps) => (
  <div className="rounded-xl border border-dashed border-border bg-muted/20 px-5 py-10 text-center">
    <Icon
      aria-hidden="true"
      className="mx-auto h-9 w-9 stroke-[1.5] text-muted-foreground"
    />
    <h2 className="mt-4 text-base font-semibold text-foreground">{title}</h2>
    {description && (
      <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
        {description}
      </p>
    )}
  </div>
);

type ErrorStateProps = {
  title: string;
  description?: string;
  onRetry: () => void;
  isRetrying?: boolean;
};

const ErrorState = ({
  title,
  description,
  onRetry,
  isRetrying = false,
}: ErrorStateProps) => (
  <div role="alert" className="flex flex-col items-center gap-3 px-5 py-8 text-center">
    <div>
      <p className="text-sm font-semibold text-semantic-danger">{title}</p>
      {description && (
        <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      )}
    </div>
    <Button
      type="button"
      size="sm"
      variant="outline"
      disabled={isRetrying}
      onClick={onRetry}
    >
      {isRetrying ? "Trying again..." : "Try again"}
    </Button>
  </div>
);

type PaginationFooterProps = {
  label: string;
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
};

/** Seven slots at most, so the arrows stay put while paging. */
const getPageSlots = (page: number, totalPages: number) => {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }
  const start = Math.min(Math.max(page - 1, 3), totalPages - 4);
  const middle = [start, start + 1, start + 2];
  return [
    1,
    page <= 4 ? 2 : null,
    ...middle,
    page >= totalPages - 3 ? totalPages - 1 : null,
    totalPages,
  ];
};

const pageArrowClass =
  "h-10 border-border bg-card px-3 text-foreground sm:size-9 sm:px-0";

const PaginationFooter = ({
  label,
  page,
  totalPages,
  onPageChange,
}: PaginationFooterProps) => (
  <nav
    aria-label="Pagination"
    className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
  >
    <p className="text-sm text-muted-foreground max-sm:text-center">{label}</p>
    {totalPages > 1 && (
      <div className="flex items-center justify-between gap-1 sm:justify-end">
        <Button
          type="button"
          aria-label="Previous page"
          variant="outline"
          className={pageArrowClass}
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeft aria-hidden="true" />
          <span className="sm:hidden">Previous</span>
        </Button>
        <span className="text-sm font-medium tabular-nums sm:hidden">
          Page {page} of {totalPages}
        </span>
        <div className="flex items-center gap-1 px-1 max-sm:hidden">
          {getPageSlots(page, totalPages).map((pageNumber, index) =>
            pageNumber === null ? (
              <span
                key={`gap-${index}`}
                aria-hidden="true"
                className="w-9 text-center text-muted-foreground"
              >
                …
              </span>
            ) : (
              <Button
                key={pageNumber}
                type="button"
                aria-current={pageNumber === page ? "page" : undefined}
                aria-label={`Page ${pageNumber}`}
                variant={pageNumber === page ? "default" : "ghost"}
                className={`h-9 min-w-9 px-2 tabular-nums ${
                  pageNumber === page ? "" : "text-muted-foreground"
                }`}
                onClick={() => onPageChange(pageNumber)}
              >
                {pageNumber}
              </Button>
            ),
          )}
        </div>
        <Button
          type="button"
          aria-label="Next page"
          variant="outline"
          className={pageArrowClass}
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          <span className="sm:hidden">Next</span>
          <ChevronRight aria-hidden="true" />
        </Button>
      </div>
    )}
  </nav>
);

export { EmptyState, ErrorState, PaginationFooter, SearchField };
