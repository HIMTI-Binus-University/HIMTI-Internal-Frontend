import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { NotificationProvider } from "@/components/notification";
import HomePage from ".";

const auth = vi.hoisted(() => ({
  signOut: vi.fn(),
  useSession: vi.fn(),
}));

const queries = vi.hoisted(() => ({ useGetMe: vi.fn() }));

vi.mock("@/config/api-client", () => ({
  default: { get: () => Promise.resolve({ data: { enabled: false } }) },
}));
vi.mock("@/utils/auth-client", () => ({ authClient: auth }));
vi.mock("@/api/auth/queries", () => ({ useGetMe: queries.useGetMe }));

const registered = { registrationCompleted: true, institutionType: "NON_BINUS" };

const renderPage = (path = "/") =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <HomePage />
    </MemoryRouter>,
  );

describe("HomePage authentication action", () => {
  afterEach(cleanup);

  beforeEach(() => {
    auth.signOut.mockReset();
    auth.useSession.mockReset();
    queries.useGetMe.mockReturnValue({ data: undefined, isLoading: false });
  });

  it("welcomes a signed-out visitor and lets them log in", () => {
    auth.useSession.mockReturnValue({ data: null, isPending: false });

    renderPage();

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Welcome to HIMTI Internal Tools",
    );
    expect(screen.getByRole("button", { name: "Continue with Google" })).toBeEnabled();
    expect(screen.queryByRole("button", { name: "Log out" })).not.toBeInTheDocument();
  });

  it("lets a signed-in user open their workspace", () => {
    auth.useSession.mockReturnValue({
      data: { user: { id: "user-1", name: "Alya Contoh", email: "alya@example.test" } },
      isPending: false,
    });
    queries.useGetMe.mockReturnValue({
      data: { ...registered, permissions: ["manage_events"], roles: [] },
      isLoading: false,
    });

    renderPage();

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Welcome, Alya");
    expect(screen.getByText("Logged in as alya@example.test")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Open workspace" })).toHaveAttribute(
      "href",
      "/login",
    );
    expect(
      screen.queryByRole("button", { name: "Continue with Google" }),
    ).not.toBeInTheDocument();
  });

  it("sends an unregistered user to finish registration", () => {
    auth.useSession.mockReturnValue({
      data: { user: { id: "user-1" } },
      isPending: false,
    });
    queries.useGetMe.mockReturnValue({
      data: { registrationCompleted: false, permissions: [], roles: [] },
      isLoading: false,
    });

    renderPage();

    expect(screen.getByRole("link", { name: "Finish registration" })).toHaveAttribute(
      "href",
      "/login",
    );
  });

  it("tells someone without a role what to do next", () => {
    const refetch = vi.fn();
    auth.useSession.mockReturnValue({
      data: { user: { id: "user-1" } },
      isPending: false,
    });
    queries.useGetMe.mockReturnValue({
      data: { ...registered, permissions: [], roles: [] },
      isLoading: false,
      refetch,
    });

    renderPage();

    expect(screen.getByRole("status")).toHaveTextContent(/any internal tools/i);
    expect(
      screen.getByRole("link", { name: "Contact the administrator" }),
    ).toHaveAttribute("href", "https://wa.me/6285716303865");
    expect(screen.queryByRole("link", { name: "Open workspace" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Check again" }));
    expect(refetch).toHaveBeenCalledOnce();
  });

  it("signs out an authenticated user", async () => {
    auth.useSession.mockReturnValue({
      data: { user: { id: "user-1" } },
      isPending: false,
    });
    auth.signOut.mockResolvedValue(undefined);

    renderPage();
    fireEvent.click(screen.getByRole("button", { name: "Log out" }));

    await waitFor(() => expect(auth.signOut).toHaveBeenCalledOnce());
  });

  it.each([
    [["manage_urls"], /cannot open that page/i],
    [[], /any internal tools/i],
  ])("explains a refused page for permissions %j", (permissions, message) => {
    auth.useSession.mockReturnValue({
      data: { user: { id: "user-1" } },
      isPending: false,
    });
    queries.useGetMe.mockReturnValue({
      data: { ...registered, permissions, roles: [] },
      isLoading: false,
    });

    renderPage("/?warning=no-permissions");

    expect(screen.getByRole("status")).toHaveTextContent(message);
  });

  it("shows why signing out failed", async () => {
    auth.useSession.mockReturnValue({
      data: { user: { id: "user-1" } },
      isPending: false,
    });
    auth.signOut.mockResolvedValue({ error: { message: "Session is locked" } });

    render(
      <NotificationProvider>
        <MemoryRouter>
          <HomePage />
        </MemoryRouter>
      </NotificationProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Log out" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Session is locked");
  });

  it("blocks signing in during the first session check only", () => {
    auth.useSession.mockReturnValue({ data: null, isPending: true });

    const { rerender } = renderPage();

    expect(screen.getByRole("button", { name: "Checking session..." })).toBeDisabled();

    // Returning to the tab checks again, which must not take the button away.
    for (const isPending of [false, true]) {
      auth.useSession.mockReturnValue({ data: null, isPending });
      rerender(
        <MemoryRouter>
          <HomePage />
        </MemoryRouter>,
      );
      expect(screen.getByRole("button", { name: "Continue with Google" })).toBeEnabled();
    }
  });
});
