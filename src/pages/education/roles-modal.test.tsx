import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { EducationRolesButton } from "./roles-modal";

const mockGetEducationRoles = vi.hoisted(() => vi.fn());
const mockGrantEducationRole = vi.hoisted(() => vi.fn());
const mockRevokeEducationRole = vi.hoisted(() => vi.fn());
const permissions = vi.hoisted(() => ["manage_education", "manage_users"]);

vi.mock("@/api/auth/queries", () => ({
  useGetMe: () => ({ data: { id: "admin-1", permissions } }),
}));

vi.mock("@/api/rbac/queries", () => ({
  useGetUsers: ({ search }: { search?: string }, enabled?: boolean) => ({
    data:
      enabled && search === "charlie@himti.org"
        ? {
            data: [
              {
                id: "charlie",
                name: "Charlie Santoso",
                email: "charlie@himti.org",
                nim: "2702123456",
              },
            ],
          }
        : { data: [] },
    isFetching: false,
    isError: false,
  }),
}));

vi.mock("@/api/education/queries", () => ({
  useGetEducationRoles: (params: unknown) => {
    mockGetEducationRoles(params);
    return {
      data: {
        roles: [
          {
            id: "role-editor",
            roleName: "Responsi Editor",
            status: "ACTIVE",
            permissions: ["edit_responsi"],
          },
          {
            id: "role-publisher",
            roleName: "Responsi Publisher",
            status: "ACTIVE",
            permissions: ["publish_responsi"],
          },
        ],
        data: [
          {
            id: "alice",
            name: "Alice Wijaya",
            email: "alice@himti.org",
            nim: "2602111111",
            roles: ["Responsi Editor"],
          },
          {
            id: "bob",
            name: "Bob Pratama",
            email: "bob@himti.org",
            nim: "2602222222",
            roles: ["Responsi Editor", "Responsi Publisher"],
          },
        ],
        pagination: { page: 1, limit: 10, total: 2, totalPages: 1 },
      },
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    };
  },
  useGetResponsiEditorCandidates: (search: string) => ({
    data:
      search === "Dina"
        ? [{ id: "dina", name: "Dina Kusuma", email: "dina@himti.org" }]
        : undefined,
    isFetching: false,
    isError: false,
  }),
  useGrantEducationRole: () => ({
    mutateAsync: mockGrantEducationRole,
    isPending: false,
  }),
  useRevokeEducationRole: () => ({
    mutateAsync: mockRevokeEducationRole,
    isPending: false,
  }),
}));

describe("EducationRolesButton & EducationRolesModal", () => {
  beforeEach(() => {
    mockGetEducationRoles.mockClear();
    mockGrantEducationRole.mockReset();
    mockRevokeEducationRole.mockReset();
  });

  it("opens a centered modal listing assigned users and filters by role", () => {
    render(<EducationRolesButton />);

    fireEvent.click(screen.getByRole("button", { name: "Responsi Roles" }));

    const dialog = screen.getByRole("dialog", { name: "Responsi Roles" });
    const assignedList = within(dialog).getByRole("list", {
      name: "Assigned users",
    });

    expect(within(assignedList).getByText("Alice Wijaya")).toBeInTheDocument();
    expect(within(assignedList).getByText("Bob Pratama")).toBeInTheDocument();
    expect(
      within(assignedList).getByRole("switch", {
        name: "Responsi Editor for Alice Wijaya",
      }),
    ).toBeChecked();
    expect(
      within(assignedList).getByRole("switch", {
        name: "Responsi Publisher for Alice Wijaya",
      }),
    ).not.toBeChecked();

    fireEvent.click(
      within(dialog).getByRole("button", { name: "Responsi Publisher" }),
    );
    expect(mockGetEducationRoles).toHaveBeenLastCalledWith(
      expect.objectContaining({ role: "Responsi Publisher", page: 1 }),
    );
    expect(
      within(assignedList).queryByText("Alice Wijaya"),
    ).not.toBeInTheDocument();
    expect(within(assignedList).getByText("Bob Pratama")).toBeInTheDocument();
  });

  it("picks an active user by email, grants stacked roles, and updates UI immediately", async () => {
    mockGrantEducationRole
      .mockResolvedValueOnce({
        userId: "charlie",
        roles: ["Responsi Editor"],
      })
      .mockResolvedValueOnce({
        userId: "charlie",
        roles: ["Responsi Editor", "Responsi Publisher"],
      });

    render(<EducationRolesButton />);
    fireEvent.click(screen.getByRole("button", { name: "Responsi Roles" }));

    fireEvent.change(screen.getByLabelText("Add user by name or email"), {
      target: { value: "charlie@himti.org" },
    });

    const resultsList = await screen.findByRole("list", {
      name: "User search results",
    });
    expect(within(resultsList).getByText("Charlie Santoso")).toBeInTheDocument();

    fireEvent.click(
      within(resultsList).getByRole("switch", {
        name: "Assign Responsi Editor to Charlie Santoso",
      }),
    );

    await waitFor(() =>
      expect(mockGrantEducationRole).toHaveBeenCalledWith({
        userId: "charlie",
        roleName: "Responsi Editor",
      }),
    );

    const assignedList = screen.getByRole("list", { name: "Assigned users" });
    expect(
      await within(assignedList).findByText("Charlie Santoso"),
    ).toBeInTheDocument();
    expect(
      within(assignedList).getByRole("switch", {
        name: "Responsi Editor for Charlie Santoso",
      }),
    ).toBeChecked();

    fireEvent.click(
      within(assignedList).getByRole("switch", {
        name: "Responsi Publisher for Charlie Santoso",
      }),
    );

    await waitFor(() =>
      expect(mockGrantEducationRole).toHaveBeenCalledWith({
        userId: "charlie",
        roleName: "Responsi Publisher",
      }),
    );

    expect(
      within(assignedList).getByRole("switch", {
        name: "Responsi Editor for Charlie Santoso",
      }),
    ).toBeChecked();
    expect(
      within(assignedList).getByRole("switch", {
        name: "Responsi Publisher for Charlie Santoso",
      }),
    ).toBeChecked();
  });

  it("revokes stacked roles independently and removes user when both are revoked", async () => {
    mockRevokeEducationRole
      .mockResolvedValueOnce({
        userId: "bob",
        roles: ["Responsi Editor"],
      })
      .mockResolvedValueOnce({
        userId: "bob",
        roles: [],
      });

    render(<EducationRolesButton />);
    fireEvent.click(screen.getByRole("button", { name: "Responsi Roles" }));

    const assignedList = screen.getByRole("list", { name: "Assigned users" });

    fireEvent.click(
      within(assignedList).getByRole("switch", {
        name: "Responsi Publisher for Bob Pratama",
      }),
    );

    await waitFor(() =>
      expect(mockRevokeEducationRole).toHaveBeenCalledWith({
        userId: "bob",
        roleName: "Responsi Publisher",
      }),
    );

    expect(
      within(assignedList).getByRole("switch", {
        name: "Responsi Publisher for Bob Pratama",
      }),
    ).not.toBeChecked();
    expect(
      within(assignedList).getByRole("switch", {
        name: "Responsi Editor for Bob Pratama",
      }),
    ).toBeChecked();

    fireEvent.click(
      within(assignedList).getByRole("switch", {
        name: "Responsi Editor for Bob Pratama",
      }),
    );

    await waitFor(() =>
      expect(mockRevokeEducationRole).toHaveBeenCalledWith({
        userId: "bob",
        roleName: "Responsi Editor",
      }),
    );

    await waitFor(() =>
      expect(
        within(assignedList).queryByText("Bob Pratama"),
      ).not.toBeInTheDocument(),
    );
  });

  it("falls back to education candidate search when manage_users is absent", async () => {
    permissions.pop();
    mockGrantEducationRole.mockResolvedValueOnce({
      userId: "dina",
      roles: ["Responsi Editor"],
    });
    try {
      render(<EducationRolesButton />);
      fireEvent.click(screen.getByRole("button", { name: "Responsi Roles" }));

      fireEvent.change(screen.getByLabelText("Add user by name"), {
        target: { value: "Dina" },
      });

      const resultsList = await screen.findByRole("list", {
        name: "User search results",
      });
      fireEvent.click(
        within(resultsList).getByRole("switch", {
          name: "Assign Responsi Editor to Dina Kusuma",
        }),
      );

      await waitFor(() =>
        expect(mockGrantEducationRole).toHaveBeenCalledWith({
          userId: "dina",
          roleName: "Responsi Editor",
        }),
      );
    } finally {
      permissions.push("manage_users");
    }
  });
});
