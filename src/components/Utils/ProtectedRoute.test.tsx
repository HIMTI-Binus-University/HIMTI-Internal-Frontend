import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ProtectedRoute } from "./ProtectedRoute";

const mocks = vi.hoisted(() => ({ useSession: vi.fn(), useGetMe: vi.fn() }));
vi.mock("@/utils/auth-client", () => ({
  authClient: { useSession: mocks.useSession, signOut: vi.fn() },
}));
vi.mock("@/api/auth/queries", () => ({ useGetMe: mocks.useGetMe }));

const renderRoute = () =>
  render(
    <MemoryRouter>
      <ProtectedRoute>
        <p>Protected content</p>
      </ProtectedRoute>
    </MemoryRouter>,
  );

describe("ProtectedRoute", () => {
  beforeEach(() => {
    mocks.useSession.mockReturnValue({ data: { user: { id: "1" } }, error: null, isPending: false });
  });

  it("offers a retry when the account cannot be loaded", () => {
    const refetch = vi.fn();
    mocks.useGetMe.mockReturnValue({ data: undefined, error: new Error(), isLoading: false, isFetching: false, refetch });
    renderRoute();

    expect(screen.getByRole("alert")).toHaveTextContent("Check your connection");
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(refetch).toHaveBeenCalledOnce();
  });

  it("offers a retry when the session check itself fails", () => {
    const refetch = vi.fn();
    mocks.useSession.mockReturnValue({ data: null, error: new Error(), isPending: false, refetch });
    mocks.useGetMe.mockReturnValue({ data: undefined, isLoading: false });
    renderRoute();

    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(refetch).toHaveBeenCalledOnce();
  });
});
