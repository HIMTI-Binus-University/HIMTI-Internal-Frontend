import type { ReactNode } from "react";

interface StatusPageProps {
  title: string;
  description: string;
  children: ReactNode;
}

/** Full-page message for when the requested page cannot be shown. */
const StatusPage = ({ title, description, children }: StatusPageProps) => (
  <main className="grid min-h-screen place-items-center bg-background p-4 sm:p-6">
    <section className="w-full max-w-lg space-y-6 rounded-xl border bg-card p-6 text-foreground sm:p-8">
      <p className="font-semibold">HIMTI Internal Tools</p>
      <h1 className="text-3xl font-bold">{title}</h1>
      <p role="alert">{description}</p>
      <div className="flex flex-wrap gap-3">{children}</div>
    </section>
  </main>
);

export default StatusPage;
