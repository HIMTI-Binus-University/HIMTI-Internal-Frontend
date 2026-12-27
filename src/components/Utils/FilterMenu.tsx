import { useState } from "react";
import type { ReactNode } from "react";
import { RotateCcw, SlidersHorizontal } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

interface FilterMenuProps {
  /** How many filters differ from their default. */
  activeCount: number;
  onReset: () => void;
  children: ReactNode;
  className?: string;
}

/** One button beside a search field that holds every filter of a list. */
export const FilterMenu = ({
  activeCount,
  onReset,
  children,
  className,
}: FilterMenuProps) => {
  const [open, setOpen] = useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          className={cn(
            "shrink-0 px-3",
            activeCount > 0 &&
              "border-primary/40 bg-semantic-info-background text-primary hover:border-primary hover:bg-semantic-info-background hover:text-primary",
            className,
          )}
        >
          <SlidersHorizontal aria-hidden="true" />
          Filters{activeCount > 0 && ` (${activeCount})`}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        sideOffset={8}
        aria-label="Filters"
        className="flex w-80 max-w-[calc(100vw-1rem)] flex-col p-0"
      >
        <div className="grid min-h-0 gap-3 overflow-y-auto overscroll-contain p-4">
          {children}
        </div>
        <div className="flex shrink-0 items-center justify-between gap-2 border-t border-border px-4 py-3">
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="-ml-2 text-danger hover:bg-danger-background hover:text-danger"
            aria-label="Reset filters"
            disabled={activeCount === 0}
            onClick={onReset}
          >
            <RotateCcw aria-hidden="true" />
            Reset
          </Button>
          <Button type="button" size="sm" onClick={() => setOpen(false)}>
            Done
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
};

/** A visible name above a control that already carries its own label. */
export const FilterField = ({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) => (
  <div className="min-w-0 space-y-1.5">
    <span
      aria-hidden="true"
      className="block text-xs font-medium text-muted-foreground"
    >
      {label}
    </span>
    {children}
  </div>
);
