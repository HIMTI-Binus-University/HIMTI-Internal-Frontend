import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { Layers3 } from "lucide-react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { NotificationProvider } from "@/components/notification";

import PageLayout from "./PageLayout";

const account = vi.hoisted(() => ({
  permissions: [] as string[],
  name: "Raka Contoh",
}));
const signOut = vi.hoisted(() => vi.fn());

vi.mock("@/utils/sign-out", () => ({ signOut }));
vi.mock("@/utils/auth-client", () => ({
  authClient: {
    useSession: () => ({
      data: { user: { name: account.name, email: "raka@example.test" } },
      isPending: false,
    }),
  },
}));
vi.mock("@/api/auth/queries", () => ({
  useGetMe: () => ({ data: { permissions: account.permissions, roles: [] } }),
}));
vi.mock("@/config/routes", () => {
  const page = (key: string, title: string, path: string, permission: string) => ({
    key,
    title,
    path,
    group: "Tools",
    isEnabled: true,
    isProtected: true,
    requiredPermission: permission,
  });
  const publicRoutes = [
    page("router-batches", "Batch", "/batches", "manage_batch"),
    page("router-rbac-roles", "Roles", "/rbac/roles", "manage_roles"),
  ];
  return {
    publicRoutes,
    getAccessibleInternalRoutes: (permissions: string[]) =>
      publicRoutes.filter((route) =>
        permissions.includes(route.requiredPermission),
      ),
  };
});

const page = (title: string) => (
  <PageLayout icon={Layers3} title={title}>
    <p>{title} content</p>
  </PageLayout>
);

// Real pages are separate components, so each one mounts its own layout.
const BatchPage = () => page("Batch");
const RolesPage = () => page("Roles");

const renderApp = () =>
  render(
    <NotificationProvider>
      <MemoryRouter initialEntries={["/batches"]}>
        <Routes>
          <Route path="/batches" element={<BatchPage />} />
          <Route path="/rbac/roles" element={<RolesPage />} />
        </Routes>
      </MemoryRouter>
    </NotificationProvider>,
  );

const setDesktop = (matches: boolean) =>
  vi.spyOn(window, "matchMedia").mockImplementation(
    (query) =>
      ({
        matches: matches && query.includes("min-width"),
        media: query,
        addEventListener: () => {},
        removeEventListener: () => {},
        addListener: () => {},
        removeListener: () => {},
      }) as unknown as MediaQueryList,
  );

describe("Sidebar", () => {
  beforeEach(() => {
    account.permissions = ["manage_batch", "manage_roles"];
    signOut.mockReset();
    window.scrollTo = vi.fn();
    setDesktop(true);
  });

  it("lists only the pages the account can open", () => {
    account.permissions = ["manage_batch"];
    renderApp();
    const nav = screen.getByRole("navigation", { name: "Primary navigation" });
    expect(within(nav).getAllByRole("link")).toHaveLength(1);
    expect(within(nav).getByRole("link", { name: "Batch" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("keeps focus on the chosen link after switching pages on a laptop", () => {
    renderApp();
    const link = screen.getByRole("link", { name: "Roles" });
    link.focus();
    fireEvent.click(link);
    expect(screen.getByText("Roles content")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Roles" })).toHaveFocus();
    expect(window.scrollTo).toHaveBeenCalledWith(0, 0);
  });

  it("keeps the collapse button and account outside the scrolling links", () => {
    renderApp();
    const nav = screen.getByRole("navigation", { name: "Primary navigation" });
    const collapse = screen.getByRole("button", { name: "Collapse sidebar" });
    expect(nav).not.toContainElement(collapse);
    expect(nav).not.toContainElement(
      screen.getByRole("button", { name: "Account menu, Raka Contoh" }),
    );

    fireEvent.click(collapse);
    const expand = screen.getByRole("button", { name: "Expand sidebar" });
    expect(expand).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(expand);
    expect(
      screen.getByRole("button", { name: "Collapse sidebar" }),
    ).toHaveAttribute("aria-expanded", "true");
  });

  it("closes the phone drawer with Escape and returns focus to the menu button", () => {
    setDesktop(false);
    renderApp();
    const toggle = screen.getByRole("button", { name: "Open navigation" });
    fireEvent.click(toggle);
    const drawer = screen.getByRole("dialog");
    expect(screen.getByRole("button", { name: "Close navigation" })).toHaveFocus();
    expect(document.querySelector("main")).toHaveAttribute("inert");
    fireEvent.keyDown(drawer, { key: "Escape" });
    expect(document.querySelector("main")).not.toHaveAttribute("inert");
    expect(toggle).toHaveFocus();
    expect(document.documentElement.style.overflow).toBe("");
  });

  it("moves focus to the new page after choosing it in the phone drawer", () => {
    setDesktop(false);
    renderApp();
    fireEvent.click(screen.getByRole("button", { name: "Open navigation" }));
    fireEvent.click(screen.getByRole("link", { name: "Roles" }));
    expect(screen.getByText("Roles content")).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(document.querySelector("main")).toHaveFocus();
  });

  it("shows the account in its menu and reports a failed sign out", async () => {
    signOut.mockResolvedValue("Could not sign out.");
    renderApp();
    const trigger = screen.getByRole("button", {
      name: "Account menu, Raka Contoh",
    });
    fireEvent.keyDown(trigger, { key: "Enter" });
    expect(screen.getByText("raka@example.test")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("menuitem", { name: "Sign out" }));
    expect(await screen.findByText("Could not sign out.")).toBeInTheDocument();
    await waitFor(() =>
      expect(trigger).toHaveAccessibleName("Account menu, Raka Contoh"),
    );
  });
});
