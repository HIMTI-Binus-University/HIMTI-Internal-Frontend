import type { ReactNode } from "react";

import { FilterMenu } from "@/components/Utils";

/** Search beside one button that holds the filters. */
export const EducationFilters = ({
  search,
  children,
  activeCount,
  onReset,
}: {
  search: ReactNode;
  children: ReactNode;
  activeCount: number;
  onReset: () => void;
}) => (
  <div className="flex items-center gap-2">
    <div className="min-w-0 flex-1">{search}</div>
    <FilterMenu
      activeCount={activeCount}
      onReset={onReset}
      className="h-11 lg:h-10"
    >
      {children}
    </FilterMenu>
  </div>
);
