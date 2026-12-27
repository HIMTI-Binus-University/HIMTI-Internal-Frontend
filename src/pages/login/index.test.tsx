import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import LoginPage from ".";

const auth = vi.hoisted(() => ({
  signIn: { social: vi.fn() },
  useSession: vi.fn(),
}));
const queries = vi.hoisted(() => ({ useGetMe: vi.fn() }));

const api = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }));

vi.mock("@/config/api-client", () => ({ default: api }));
vi.mock("@/utils/auth-client", () => ({ authClient: auth }));
vi.mock("@/api/auth/queries", () => ({ useGetMe: queries.useGetMe }));

const renderPage = () =>
  render(
    <MemoryRouter>
      <LoginPage />
    </MemoryRouter>,
  );

describe("LoginPage content", () => {
  afterEach(cleanup);

  beforeEach(() => {
    api.get.mockReset().mockResolvedValue({ data: { enabled: false } });
    api.post.mockReset();
    auth.signIn.social.mockReset();
    auth.useSession.mockReset();
    queries.useGetMe.mockReset();
    auth.useSession.mockReturnValue({ data: null });
    queries.useGetMe.mockReturnValue({ data: undefined, isLoading: false });
  });

  it("renders the sign-in content and navigation", async () => {
    renderPage();

    expect(
      screen.getByRole("link", { name: "HIMTI BINUS Internal Tools" }),
    ).toHaveAttribute("href", "/");
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Welcome to HIMTI Internal Tools",
    );
    expect(
      screen.getByText("Log in with your authorized HIMTI Google account."),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Continue with Google" })).toBeEnabled();
    expect(
      screen.getByRole("link", { name: "Contact the administrator" }),
    ).toHaveAttribute("href", "https://wa.me/6285716303865");
    await waitFor(() => expect(api.get).toHaveBeenCalledOnce());
    expect(
      screen.queryByRole("button", { name: "Development System login" }),
    ).not.toBeInTheDocument();
  });

  it("starts Google sign-in with the same addresses and shows its error", async () => {
    auth.signIn.social.mockImplementation((_body, { onError }) =>
      onError({ error: { message: "This account is not allowed." } }),
    );
    renderPage();
    fireEvent.click(screen.getByRole("button", { name: "Continue with Google" }));

    expect(auth.signIn.social.mock.calls[0][0]).toEqual({
      provider: "google",
      callbackURL: `${window.location.origin}/login`,
      errorCallbackURL: `${window.location.origin}/auth/error`,
    });
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "This account is not allowed.",
    );
    expect(screen.getByRole("button", { name: "Continue with Google" })).toBeEnabled();
  });

  it("reports progress only on the sign-in method that was used", async () => {
    api.get.mockResolvedValue({ data: { enabled: true } });
    api.post.mockReturnValue(new Promise(() => undefined));
    renderPage();
    fireEvent.click(
      await screen.findByRole("button", { name: "Development System login" }),
    );

    expect(screen.getByRole("button", { name: "Signing in..." })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Continue with Google" })).toBeDisabled();
    expect(screen.getByRole("status")).toHaveTextContent("Signing in...");
  });

  it("waits for the first session check", () => {
    auth.useSession.mockReturnValue({ data: null, isPending: true });
    renderPage();

    expect(screen.getByRole("button", { name: "Checking session..." })).toBeDisabled();
  });

  it("offers a retry when the account could not be loaded", () => {
    const refetch = vi.fn();
    auth.useSession.mockReturnValue({ data: { user: { id: "user-1" } } });
    queries.useGetMe.mockReturnValue({ data: undefined, isLoading: false, refetch });
    renderPage();

    expect(screen.getByRole("alert")).toHaveTextContent(
      "You are signed in, but your account could not be loaded.",
    );
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(refetch).toHaveBeenCalledOnce();
  });
});
