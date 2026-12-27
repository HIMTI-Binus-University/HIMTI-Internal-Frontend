/* eslint-disable react-refresh/only-export-components -- the hooks and components share one context. */
import * as React from "react";

/** Slightly longer than the closing animations in index.css. */
export const EXIT_DURATION = 180;

/** Holds on to a value for one closing animation after it is cleared. */
export function useExit<T>(value: T | null | undefined | false) {
  const last = React.useRef(value);
  const [, rerender] = React.useReducer((count: number) => count + 1, 0);
  const isPresent = Boolean(value);
  if (isPresent) last.current = value;

  React.useEffect(() => {
    if (isPresent || !last.current) return;
    const timer = window.setTimeout(() => {
      last.current = null;
      rerender();
    }, EXIT_DURATION);
    return () => window.clearTimeout(timer);
  }, [isPresent]);

  return { value: last.current || null, isClosing: !isPresent };
}

const ClosingContext = React.createContext(false);
const OpenContext = React.createContext(true);

/**
 * Wrap a dialog that is rendered only while it is needed, as in
 * `<DialogPresence>{target && <EditDialog />}</DialogPresence>`,
 * so it can animate out before it is removed.
 */
export function DialogPresence({ children }: { children: React.ReactNode }) {
  const { value, isClosing } = useExit(children);
  return (
    <ClosingContext.Provider value={isClosing}>{value}</ClosingContext.Provider>
  );
}

interface RootProps {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  children?: React.ReactNode;
}

/** Lets a dialog's content know that it is closing. */
export function withPresence<Props extends RootProps>(
  Root: React.ComponentType<Props>,
) {
  return function PresenceRoot(props: Props) {
    const [innerOpen, setInnerOpen] = React.useState(props.defaultOpen ?? false);
    const isClosing = React.useContext(ClosingContext);
    const open = (props.open ?? innerOpen) && !isClosing;

    return (
      <ClosingContext.Provider value={false}>
        <OpenContext.Provider value={open}>
          <Root
            {...props}
            open={open}
            onOpenChange={(next: boolean) => {
              setInnerOpen(next);
              props.onOpenChange?.(next);
            }}
          />
        </OpenContext.Provider>
      </ClosingContext.Provider>
    );
  };
}

/** Keeps the last open content on screen, so it does not go blank mid-exit. */
export function useStableChildren(children: React.ReactNode) {
  const open = React.useContext(OpenContext);
  const last = React.useRef(children);
  if (open) last.current = children;
  return last.current;
}
