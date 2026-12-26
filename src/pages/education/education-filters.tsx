import { useId, useState, type ReactNode } from "react";
import { RotateCcw, SlidersHorizontal } from "lucide-react";

import { Button } from "@/components/ui/button";

/** Search with its filters. On phones the filters open from one button. */
export function EducationFilters({
  search,
  children,
  activeCount,
  onReset,
  className,
}: {
  search: ReactNode;
  children: ReactNode;
  activeCount: number;
  onReset?: () => void;
  /** Grid columns from the sm breakpoint up. */
  className: string;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();

  return (
    <div
      className={`grid grid-cols-[minmax(0,1fr)_auto] gap-2 [&>*]:min-w-0 ${className}`}
    >
      {search}
      <Button
        type="button"
        variant="outline"
        className="h-11 px-3 sm:hidden"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((value) => !value)}
      >
        <SlidersHorizontal aria-hidden="true" />
        Filters{activeCount > 0 && ` (${activeCount})`}
      </Button>
      <div
        id={id}
        className={`${open ? "grid" : "hidden"} col-span-full grid-cols-2 gap-2 sm:contents [&>*]:min-w-0`}
      >
        {children}
        {onReset && (
          <Button
            type="button"
            variant="outline"
            className="h-11 border-danger-border px-3 text-danger hover:border-danger-border hover:bg-danger-background hover:text-danger lg:h-10"
            aria-label="Reset filters"
            onClick={onReset}
          >
            <RotateCcw aria-hidden="true" />
            Reset
          </Button>
        )}
      </div>
    </div>
  );
}
