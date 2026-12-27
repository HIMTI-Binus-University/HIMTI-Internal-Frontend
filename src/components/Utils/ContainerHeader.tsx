import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

interface ContainerHeaderProps {
  id?: string;
  className?: string;
  children: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
}

/** The heading of a section inside a page. Page titles use PageHeader. */
const ContainerHeader = ({
  id,
  className,
  children,
  description,
  actions,
}: ContainerHeaderProps) => (
  <div
    className={cn(
      "flex flex-wrap items-center justify-between gap-x-4 gap-y-3",
      className,
    )}
  >
    <div className="min-w-0 flex-1 basis-24">
      <h2
        id={id}
        className="text-lg font-semibold leading-7 tracking-tight text-foreground"
      >
        {children}
      </h2>
      {description && (
        // Phones keep the title and its button on one line instead.
        <p
          className={cn(
            "mt-0.5 text-sm leading-5 text-muted-foreground",
            actions && "max-sm:hidden",
          )}
        >
          {description}
        </p>
      )}
    </div>
    {actions && (
      <div className="flex flex-wrap items-center gap-2">{actions}</div>
    )}
  </div>
);

export default ContainerHeader;
