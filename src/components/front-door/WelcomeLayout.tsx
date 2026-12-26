import type { ReactNode } from "react";
import { Link } from "react-router-dom";

import DeskScene from "./DeskScene";

interface WelcomeLayoutProps {
  title: string;
  /** Shown at the top right. */
  action?: ReactNode;
  children: ReactNode;
}

/** The screen people see before they reach their tools. */
const WelcomeLayout = ({ title, action, children }: WelcomeLayoutProps) => (
  <div className="flex min-h-svh flex-col overflow-x-clip bg-background text-foreground">
    <header className="mx-auto flex min-h-16 w-full max-w-7xl items-center justify-between gap-4 px-5 sm:px-8 lg:min-h-24">
      <Link
        to="/"
        className="flex min-h-11 items-center gap-3 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
      >
        <img
          data-himti-brand-target
          src="/logo-himti.png"
          alt=""
          className="size-10 shrink-0 object-contain"
        />
        <span className="text-sm leading-5">
          <span className="block font-bold">HIMTI BINUS</span>{" "}
          <span className="block text-muted-foreground">Internal Tools</span>
        </span>
      </Link>
      {action}
    </header>

    <main className="mx-auto grid w-full max-w-7xl flex-1 content-center items-center px-5 pb-8 sm:px-8 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] lg:gap-10 lg:pb-12">
      <DeskScene className="mx-auto h-[min(38svh,21rem)] w-full max-w-full lg:order-last lg:-mr-10 lg:h-auto lg:max-h-[calc(100svh-9rem)] lg:w-[calc(100%+2.5rem)] [@media(max-height:480px)]:max-lg:hidden [@media(max-height:640px)]:max-lg:h-[28svh]" />
      <div className="mx-auto w-full max-w-md max-lg:text-center lg:mx-0">
        <h1 className="mt-5 text-3xl font-bold leading-[1.12] tracking-[-0.025em] [overflow-wrap:anywhere] sm:text-4xl lg:mt-0 lg:text-5xl">
          {title}
        </h1>
        {children}
      </div>
    </main>
  </div>
);

export default WelcomeLayout;
