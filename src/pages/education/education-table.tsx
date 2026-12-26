import "./education-table.css";
import { forwardRef, type ReactNode } from "react";

import { Button, type ButtonProps } from "@/components/ui/button";

export function EducationTable({
  caption,
  columns,
  children,
  state,
  minWidth = "min-w-[720px]",
  dense = false,
  cards = true,
}: {
  caption: string;
  columns: readonly string[];
  children?: ReactNode;
  state?: ReactNode;
  /** Tailwind min-width class for the table; the region scrolls horizontally below it. */
  minWidth?: string;
  /** Tighter horizontal cell padding for tables with many columns. */
  dense?: boolean;
  /** Show rows as cards when the columns do not fit. */
  cards?: boolean;
}) {
  const cellX = dense ? "px-3 sm:px-4" : "px-5";
  return (
    <div className={`education-table w-full min-w-0 ${cards ? "education-table-cards" : ""}`}>
    <div
      role="region"
      aria-label={caption}
      tabIndex={0}
      className="relative w-full min-w-0 overflow-auto lg:max-h-[75dvh] overscroll-x-contain rounded-xl border border-border bg-card focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring"
    >
      <table className={`w-full ${minWidth} text-left text-sm`}>
        <caption className="sr-only">{caption}</caption>
        <thead className="sticky top-0 z-10 bg-muted">
          <tr>
            {columns.map((column) => (
              <th
                key={column}
                scope="col"
                className={`whitespace-nowrap border-b border-border ${cellX} py-3 text-xs font-semibold text-muted-foreground`}
              >
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody
          className={`divide-y divide-border [&>tr]:hover:bg-muted/30 [&>tr>td]:py-3 [&>tr>td]:align-middle ${dense ? "[&>tr>td]:px-3 sm:[&>tr>td]:px-4" : "[&>tr>td]:px-5"}`}
        >
          {children}
        </tbody>
      </table>
      {state && (
        <div className="sticky left-0 space-y-3 px-4 py-12 leading-6 [&_[role=alert]]:text-destructive [&_[role=status]]:font-medium text-center text-sm text-muted-foreground">
          {state}
        </div>
      )}
    </div>
    </div>
  );
}

export const EducationTableAction = forwardRef<HTMLButtonElement, ButtonProps>(
  function EducationTableAction(props, ref) {
    return (
      <Button
        title={props["aria-label"]}
        {...props}
        ref={ref}
        type="button"
        variant="outline"
        size="sm"
        className="min-h-11 min-w-11 whitespace-nowrap lg:min-h-9 lg:min-w-9"
      />
    );
  },
);
