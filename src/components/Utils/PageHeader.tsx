import type { ReactNode } from "react";

interface PageHeaderProps {
  title: ReactNode;
  description?: ReactNode;
  /** Status beside the title. */
  badge?: ReactNode;
  /** An avatar or similar, before the title. */
  leading?: ReactNode;
  /** The page's main buttons. They get their own full-width row on phones. */
  actions?: ReactNode;
}

/** The heading of every page. PageLayout renders it from its own props. */
const PageHeader = ({
  title,
  description,
  badge,
  leading,
  actions,
}: PageHeaderProps) => (
  <header className="flex shrink-0 flex-wrap items-center justify-between gap-x-6 gap-y-4">
    <div className="flex min-w-0 flex-1 basis-72 sm:basis-96 items-center gap-4">
      {leading}
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <h1 className="min-w-0 text-2xl font-bold leading-8 tracking-tight text-foreground [overflow-wrap:anywhere]">
            {title}
          </h1>
          {badge}
        </div>
        {description && (
          <div className="mt-1 max-w-3xl text-sm leading-5 text-muted-foreground [overflow-wrap:anywhere]">
            {description}
          </div>
        )}
      </div>
    </div>
    {actions && <div className="page-actions min-w-0">{actions}</div>}
  </header>
);

export default PageHeader;
