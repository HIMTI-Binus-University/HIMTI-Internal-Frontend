import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { AxiosError, type AxiosResponse } from "axios";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type * as UtilsModule from "@/components/Utils";

import apiClient from "@/config/api-client";
import RolesPage from ".";

vi.mock("@/config/api-client", () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}));
vi.mock("@/components/Utils", async (importOriginal) => ({
  ...(await importOriginal<typeof UtilsModule>()),
  PageLayout: ({ children }: { children: React.ReactNode }) => <main>{children}</main>,
}));

const api = vi.mocked(apiClient);
const permissions = ["read_a", "read_b"].map((name) => ({ id: name, name, status: "ACTIVE" }));
const refused = (message: string) =>
  new AxiosError("refused", undefined, undefined, undefined, {
    status: 409,
    data: { message },
  } as AxiosResponse);

const openRole = async () => {
  fireEvent.click(await screen.findByRole("button", { name: "Edit Helpers" }));
  const dialog = within(screen.getByRole("dialog"));
  await dialog.findByRole("checkbox", { name: "read_a" });
  return dialog;
};

describe("RolesPage", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    api.get.mockImplementation((url) =>
      Promise.resolve({
        data: {
          data: url.includes("permission")
            ? permissions
            : [{ id: "r1", roleName: "Helpers", status: "ACTIVE", permissions: [permissions[0]] }],
          meta: { totalPages: 1 },
        },
      }),
    );
    render(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <RolesPage />
      </QueryClientProvider>,
    );
  });

  it("discards permission changes on Cancel", async () => {
    let dialog = await openRole();
    fireEvent.click(dialog.getByRole("checkbox", { name: "read_a" }));
    fireEvent.click(dialog.getByRole("button", { name: "Cancel" }));

    dialog = await openRole();
    expect(dialog.getByRole("checkbox", { name: "read_a" })).toBeChecked();
    expect(api.delete).not.toHaveBeenCalled();
  });

  it("saves changes on Save, then reports and retries only what failed", async () => {
    api.delete.mockResolvedValue({ data: {} });
    api.post.mockRejectedValueOnce(refused("read_b is locked")).mockResolvedValue({ data: {} });
    const dialog = await openRole();
    fireEvent.click(dialog.getByRole("checkbox", { name: "read_a" }));
    fireEvent.click(dialog.getByRole("checkbox", { name: "read_b" }));
    fireEvent.click(dialog.getByRole("button", { name: "Save" }));

    const alert = await dialog.findByRole("alert");
    expect(alert).toHaveTextContent("Not saved: read_b.");
    expect(alert).toHaveTextContent("Reason: read_b is locked");
    expect(alert).toHaveTextContent("Saved: read_a.");

    fireEvent.click(dialog.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(api.post).toHaveBeenCalledTimes(2);
    expect(api.delete).toHaveBeenCalledTimes(1);
    expect(api.patch).not.toHaveBeenCalled();
  });

  it("keeps the delete dialog open with the server's reason", async () => {
    api.patch.mockRejectedValue(refused("The Admin role cannot be deleted"));
    fireEvent.click(await screen.findByRole("button", { name: "Delete Helpers" }));
    const dialog = within(screen.getByRole("alertdialog"));
    fireEvent.click(dialog.getByRole("button", { name: "Delete" }));

    expect(await dialog.findByRole("alert")).toHaveTextContent("The Admin role cannot be deleted");
  });
});
