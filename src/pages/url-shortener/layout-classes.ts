/** Keeps tall dialogs reachable on short screens. */
export const scrollableDialog = "max-h-[calc(100dvh-2rem)] overflow-y-auto";

/** The page header does not shrink its actions, so phones get a fixed width. */
export const workspaceActionsClass =
  "flex w-[calc(100vw-3.75rem)] flex-wrap items-center gap-2 sm:w-auto";

/** Page buttons wrap instead of running off the screen on phones. */
export const paginationClass = "[&_nav>div]:flex-wrap";
