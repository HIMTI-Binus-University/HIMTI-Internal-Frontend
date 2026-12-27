import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { createMemoryRouter, Link, MemoryRouter, Outlet, RouterProvider, useLocation } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

import EducationPage from ".";
import SummaryEditorPage from "./summary-editor-page";
const mockResponsiQueries = vi.hoisted(() => vi.fn());
const mockResponsiVersions = vi.hoisted(() => vi.fn().mockReturnValue([]));
const mockRestoreResponsi = vi.hoisted(() => vi.fn());
const mockApprove = vi.hoisted(() => vi.fn());
const mockAssignEditors = vi.hoisted(() => vi.fn());
const mockSummaryDetails = vi.hoisted(() => vi.fn());


const permissions = vi.hoisted(() => ["manage_education", "manage_users"]);

vi.mock("@/api/auth/queries", () => ({
  useGetMe: () => ({ data: { id: "test-user", permissions } }),
}));

vi.mock("@/api/rbac/queries", () => ({
  useGetUsers: ({ search }: { search?: string }) => ({
    data: { data: search === "alice@example.org"
      ? [{ id: "alice", name: "Alice", email: search }] : [] },
  }),
}));

vi.mock("@/api/study-clubs/queries", () => ({
  useGetStudyClubs: () => ({
    data: {
      data: [],
      pagination: { page: 1, limit: 6, total: 0, totalPages: 1 },
    },
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }),
  useCreateStudyClub: () => ({ mutateAsync: vi.fn() }),
  useUpdateStudyClub: () => ({ mutateAsync: vi.fn() }),
}));

vi.mock("@/components/Utils/PageLayout", () => ({
  default: ({ children, backTo }: { children: React.ReactNode; backTo?: string }) => (
    <main>{backTo && <Link to={backTo}>Go back</Link>}{children}</main>
  ),
}));

const mockCreate = vi.fn().mockResolvedValue({
  id: "new-course",
  name: "New Course",
  code: "NC-101",
  status: "ACTIVE",
});
const mockCreateResponsi = vi.fn().mockResolvedValue({
  id: "created-responsi",
  title: "New Responsi",
  course: "Algorithm & Programming",
  academicPeriod: "2026/2027",
  examType: "Mid Exam",
  pic: "Joshua",
  status: "DRAFT",
  lastUpdated: new Date().toISOString(),
});
const mockUpdateResponsi = vi.fn().mockResolvedValue({
  id: "dynamic-programming",
  title: "Dynamic Programming",
  course: "Algorithm & Programming",
  academicPeriod: "2026/2027",
  examType: "Mid Exam",
  pic: "Joshua",
  status: "UNDER_REVIEW",
  lastUpdated: new Date().toISOString(),
});
const mockUpdate = vi.fn().mockResolvedValue({
  id: "algorithm-programming",
  name: "Algorithm & Programming Updated",
  code: "CS-101",
  status: "ACTIVE",
});

vi.mock("@/api/education/queries", () => ({
  useGetEducationAnnouncement: () => ({
    data: { text: "", link: "", active: false },
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }),
  useUpdateEducationAnnouncement: () => ({
    mutateAsync: vi.fn().mockResolvedValue({ text: "", link: "", active: false }),
    isPending: false,
  }),
  useGetCourseGroups: () => ({
    data: [
      {
        id: "algorithm-programming",
        name: "Algorithm & Programming",
        code: "CS-101",
        status: "ACTIVE",
      },
      { id: "calculus", name: "Calculus", code: "MA-101", status: "ACTIVE" },
      {
        id: "database-systems",
        name: "Database Systems",
        code: "CS-204",
        status: "ACTIVE",
      },
    ],
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }),
  useCreateCourseGroup: () => ({
    mutateAsync: mockCreate,
    isPending: false,
  }),
  useUpdateCourseGroup: () => ({
    mutateAsync: mockUpdate,
    isPending: false,
  }),
  useGetResponsies: (params: { search?: string; course?: string; summaryType?: string; page: number; limit: number }) => {
    mockResponsiQueries(params);
    const rows = summaryRows.filter((row) =>
      (!params.search || row.title.includes(params.search)) &&
      (!params.course || row.course === params.course) &&
      (!params.summaryType || row.summaryType === params.summaryType));
    return {
      data: {
        data: rows.slice((params.page - 1) * params.limit, params.page * params.limit),
        pagination: {
          page: params.page,
          limit: params.limit,
          total: rows.length,
          totalPages: Math.max(1, Math.ceil(rows.length / params.limit)),
        },
      },
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    };
  },
  useGetResponsi: (id?: string) => ({
    data: id === "dynamic-programming"
      ? { ...mockUpdateResponsiSnapshot, content: "## Dynamic Programming\n\nStored Markdown", ...mockSummaryDetails() }
      : id === "created-responsi"
        ? { ...mockCreatedResponsiSnapshot, content: "## Draft" }
        : undefined,
    error: id === "missing" ? { isAxiosError: true, response: { status: 404 } } : null,
    isLoading: false,
    isError: false,
  }),
  useGetResponsiVersions: () => ({
    data: mockResponsiVersions(),
    isLoading: false,
    isError: false,
  }),
  useApproveResponsi: () => ({ mutateAsync: mockApprove, isPending: false }),
  useAssignResponsiEditors: () => ({ mutateAsync: mockAssignEditors, isPending: false }),
  useGetResponsiEditorCandidates: (search: string) => ({
    data: search === "Alice" ? [{ id: "alice", name: "Alice" }] : undefined,
    isFetching: false,
    isError: false,
  }),
  useCreateResponsi: () => ({
    mutateAsync: mockCreateResponsi,
    isPending: false,
  }),
  useUpdateResponsi: () => ({
    mutateAsync: mockUpdateResponsi,
    isPending: false,
  }),
  useRestoreResponsiVersion: () => ({
    mutateAsync: mockRestoreResponsi,
    isPending: false,
  }),
  useDeleteResponsi: () => ({
    mutateAsync: vi.fn().mockResolvedValue({ success: true }),
    isPending: false,
  }),
}));

const summaryRows = [
  ["dynamic-programming", "Dynamic Programming", "Algorithm & Programming"],
  ["limits", "Limits and Continuity", "Calculus"],
  ["normalization", "Database Normalization", "Database Systems"],
  ["graphs", "Graph Algorithms", "Algorithm & Programming"],
  ["scheduling", "Process Scheduling", "Operating Systems"],
  ["subnetting", "Subnetting", "Computer Networks"],
  ["recursion", "Recursion", "Algorithm & Programming"],
].map(([id, title, course]) => ({
  id, title, course,
  summaryType: "Responsi",
  academicPeriod: "2021/2022",
  examType: "Mid Exam",
  pic: "Demo Person",
  status: "PUBLISHED",
  lastUpdated: "2026-10-25T09:36:00Z",
}));

const mockUpdateResponsiSnapshot = {
  id: "dynamic-programming",
  title: "Dynamic Programming",
  course: "Algorithm & Programming",
  academicPeriod: "2026/2027",
  examType: "Mid Exam",
  pic: "Joshua",
  status: "DRAFT",
};
const mockCreatedResponsiSnapshot = {
  ...mockUpdateResponsiSnapshot,
  id: "created-responsi",
  title: "New Responsi",
  summaryType: "Study Club",
};

const TestRoutes = () => {
  const location = useLocation();
  return (
    <>
      <output aria-label="Current URL">{location.pathname}{location.search}</output>
      <Outlet />
    </>
  );
};

const renderPage = (url = "/education") =>
  render(
    <RouterProvider
      router={createMemoryRouter(
        [{
          element: <TestRoutes />,
          children: [
            { path: "/education", element: <EducationPage /> },
            { path: "/education/summaries/:id", element: <SummaryEditorPage /> },
          ],
        }],
        { initialEntries: [url] },
      )}
    />,
  );

const selectEducationOption = async (label: string, option: string) => {
  const trigger = screen.getByRole("combobox", { name: label });
  fireEvent.click(trigger);
  const item = await screen.findByRole("option", { name: option });
  fireEvent.mouseMove(item);
  fireEvent.click(item);
  await waitFor(() =>
    expect(trigger).toHaveAttribute("aria-expanded", "false"),
  );
};

describe("EducationPage", () => {
  it("switches sections from the mobile dropdown", async () => {
    renderPage();
    const select = await screen.findByLabelText("Education section");
    fireEvent.change(select, { target: { value: "course-groups" } });
    expect(select).toHaveValue("course-groups");
    expect(screen.getByRole("tab", { name: "Course Groups" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  });

  it("shows Publish after a reviewer approves the saved summary", async () => {
    mockSummaryDetails.mockReturnValue({ status: "UNDER_REVIEW" });
    mockApprove.mockResolvedValue({ approvedById: "reviewer-1" });
    try {
      renderPage("/education/summaries/dynamic-programming");
      expect(screen.queryByRole("button", { name: "Publish summary" })).not.toBeInTheDocument();
      fireEvent.click(screen.getByRole("button", { name: "Approve summary" }));
      const confirmation = screen.getByRole("alertdialog", { name: "Approve summary?" });
      fireEvent.click(within(confirmation).getByRole("button", { name: "Approve summary" }));
      expect(await screen.findAllByRole("button", { name: "Publish summary" })).not.toHaveLength(0);
      expect(mockApprove).toHaveBeenCalledWith("dynamic-programming");
    } finally {
      mockSummaryDetails.mockReset();
    }
  });

  it("assigns a user from the editor search results", async () => {
    mockAssignEditors.mockResolvedValue({});
    renderPage("/education/summaries/dynamic-programming");
    fireEvent.click(screen.getByRole("button", { name: "Assign editors" }));
    fireEvent.change(screen.getByLabelText("Search by name or email"), {
      target: { value: "alice@example.org" },
    });
    fireEvent.click(await screen.findByRole("button", { name: "Add Alice" }));
    expect(screen.queryByRole("button", { name: "Add Alice" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Remove Alice" }));
    fireEvent.click(screen.getByRole("button", { name: "Add Alice" }));
    fireEvent.click(screen.getByRole("button", { name: "Save assignments" }));
    await waitFor(() =>
      expect(mockAssignEditors).toHaveBeenCalledWith({ id: "dynamic-programming", editorIds: ["alice"] }),
    );
  });

  it("keeps education candidate selection available without directory access", async () => {
    permissions.pop();
    try {
      renderPage("/education/summaries/dynamic-programming");
      fireEvent.click(screen.getByRole("button", { name: "Assign editors" }));
      fireEvent.change(screen.getByLabelText("Search by name"), { target: { value: "Alice" } });
      fireEvent.click(await screen.findByRole("button", { name: "Add Alice" }));
      expect(screen.getByRole("button", { name: "Remove Alice" })).toBeEnabled();
    } finally {
      permissions.push("manage_users");
    }
  });

  it("locks a published summary until the return to draft is confirmed", async () => {
    mockSummaryDetails.mockReturnValue({ status: "PUBLISHED" });
    try {
      renderPage("/education/summaries/dynamic-programming");
      expect(screen.getByText(/Return it to draft before editing/)).toBeVisible();
      expect(screen.getByLabelText("Title")).toBeDisabled();
      expect(screen.queryByRole("button", { name: "Save draft" })).toBeNull();
      mockUpdateResponsi.mockResolvedValueOnce(mockUpdateResponsiSnapshot);
      fireEvent.click(screen.getByRole("button", { name: "Return to draft" }));
      const dialog = screen.getByRole("alertdialog");
      fireEvent.click(within(dialog).getByRole("button", { name: "Return to draft" }));
      expect(await screen.findByRole("button", { name: "Save draft" })).toBeEnabled();
      expect(mockUpdateResponsi).toHaveBeenCalledWith({ id: "dynamic-programming", status: "DRAFT" });
    } finally {
      mockSummaryDetails.mockReset();
    }
  });

  it("restores a published version after confirmation", async () => {
    mockResponsiVersions.mockReturnValue([
      {
        id: "snapshot-1",
        version: "v1",
        createdAt: "2026-11-24T00:00:00Z",
      },
    ]);
    mockRestoreResponsi.mockResolvedValue({
      id: "dynamic-programming",
      content: "# Restored",
      status: "UNDER_REVIEW",
    });
    try {
      renderPage();
      fireEvent.click(
        screen.getByRole("link", { name: "Dynamic Programming" }),
      );
      const editor = await screen.findByRole("textbox", { name: "Summary content" }, { timeout: 5000 });
      fireEvent.click(await screen.findByRole("button", { name: "History" }));
      fireEvent.click(screen.getByRole("button", { name: "Restore v1" }));
      expect(mockRestoreResponsi).not.toHaveBeenCalled();
      fireEvent.click(screen.getByRole("button", { name: "Restore v1" }));
      await waitFor(() =>
        expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument(),
      );
      expect(mockRestoreResponsi).toHaveBeenCalledWith({
        id: "dynamic-programming",
        versionId: "snapshot-1",
      });
      const history = await screen.findByRole("dialog", { name: "Version history" });
      fireEvent.click(within(history).getByRole("button", { name: "Close" }));
      await waitFor(() => expect(editor).toHaveTextContent("Restored"));
    } finally {
      mockResponsiVersions.mockReturnValue([]);
    }
  }, 10000);

  it("opens on the Summaries tab with its summary table", () => {
    renderPage();

    expect(screen.getByRole("tab", { name: "Summaries" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByText("Dynamic Programming")).toBeInTheDocument();
    expect(screen.getAllByText("Published").length).toBeGreaterThan(0);
    expect(screen.getByText(/Showing 1-6 of \d+ results/)).toBeInTheDocument();
  });

  it("filters summaries by search once typing stops", async () => {
    renderPage();

    fireEvent.change(screen.getByLabelText("Search summaries"), {
      target: { value: "Database Normalization" },
    });

    expect(screen.getByText("Dynamic Programming")).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.queryByText("Dynamic Programming")).not.toBeInTheDocument(),
    );
    expect(screen.getByText("Database Normalization")).toBeInTheDocument();
    expect(screen.getByText("Showing 1-1 of 1 results")).toBeInTheDocument();
  });

  it("filters summary type before pagination and resets all filters with the icon button", async () => {
    renderPage();
    fireEvent.click(screen.getByRole("button", { name: "Page 2" }));
    fireEvent.click(screen.getByRole("button", { name: /^Filters/ }));
    await selectEducationOption("Filter by summary type", "Study Club");
    expect(mockResponsiQueries).toHaveBeenLastCalledWith(
      expect.objectContaining({ summaryType: "Study Club", page: 1 }),
    );
    expect(
      screen.getByText("No summaries match these filters."),
    ).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Search summaries"), {
      target: { value: "nothing matches" },
    });
    fireEvent.click(screen.getAllByRole("button", { name: "Reset filters" })[0]);
    expect(screen.getByLabelText("Search summaries")).toHaveValue("");
    expect(
      screen.getByRole("combobox", { name: "Filter by summary type" }),
    ).toHaveTextContent("All Types");
    expect(mockResponsiQueries).toHaveBeenLastCalledWith(
      expect.objectContaining({ summaryType: undefined, page: 1 }),
    );
    expect(screen.getByText("Dynamic Programming")).toBeInTheDocument();
  });

  it("preselects the filtered type for new summaries and sends type on create and edit", async () => {
    renderPage();
    fireEvent.click(screen.getByRole("button", { name: /^Filters/ }));
    await selectEducationOption("Filter by summary type", "Study Club");
    fireEvent.click(screen.getByRole("link", { name: "Create summary" }));
    expect(
      screen.getByRole("combobox", { name: "Summary type" }),
    ).toHaveTextContent("Study Club");
    fireEvent.click(screen.getByRole("button", { name: "Save draft" }));
    await waitFor(() =>
      expect(mockCreateResponsi).toHaveBeenLastCalledWith(
        expect.objectContaining({ summaryType: "Study Club" }),
      ),
    );
    expect(screen.getByLabelText("Current URL")).toHaveTextContent("/education/summaries/created-responsi");
    await selectEducationOption("Summary type", "Responsi");
    fireEvent.click(screen.getByRole("button", { name: "Save draft" }));
    await waitFor(() =>
      expect(mockUpdateResponsi).toHaveBeenLastCalledWith(
        expect.objectContaining({
          id: "created-responsi",
          summaryType: "Responsi",
        }),
      ),
    );
  });

  it("opens the Responsi workspace from a row and returns to the table", async () => {
    renderPage();

    fireEvent.click(
      screen.getByRole("link", { name: "Dynamic Programming" }),
    );

    expect(
      screen.getByRole("heading", { name: "Document" }),
    ).toBeInTheDocument();
    expect(await screen.findByRole("textbox", { name: "Summary content" }))
      .toHaveTextContent("Dynamic Programming");
    expect(screen.getByLabelText("Current URL")).toHaveTextContent("/education/summaries/dynamic-programming");

    fireEvent.click(
      screen.getByRole("link", { name: "Go back" }),
    );

    expect(screen.getByText(/Showing 1-6 of \d+ results/)).toBeInTheDocument();
  });

  it("filters and selects a Course Group with its brief summary", () => {
    renderPage();

    fireEvent.click(screen.getByRole("tab", { name: "Course Groups" }));
    expect(
      screen.getByRole("heading", { name: "Course Groups" }),
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Search courses"), {
      target: { value: "Calculus" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Calculus" }));

    expect(
      screen.getByRole("heading", { name: "Calculus" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Brief Summary" }),
    ).toBeInTheDocument();
  });

  it("switches tabs and keeps the shell tab state", () => {
    renderPage();

    fireEvent.click(screen.getByRole("tab", { name: "Schedules" }));

    expect(screen.getByRole("tab", { name: "Schedules" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(
      screen.getByText("Manage Study Club and Responsi schedules."),
    ).toBeInTheDocument();
  });

  it.each([
    ["summaries", "Summaries"],
    ["schedules", "Schedules"],
    ["responsi", "Summaries"],
    ["study-clubs", "Schedules"],
  ])("opens %s links on the %s tab", (tab, label) => {
    render(
      <MemoryRouter initialEntries={[`/education?tab=${tab}`]}>
        <EducationPage />
      </MemoryRouter>,
    );
    expect(screen.getByRole("tab", { name: label })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByRole("heading", { name: label })).toBeInTheDocument();
  });

  it("preselects course when opened with course query param", () => {
    render(
      <MemoryRouter
        initialEntries={["/education?tab=responsi&course=Calculus"]}
      >
        <EducationPage />
      </MemoryRouter>,
    );

    expect(screen.getAllByText("Limits and Continuity").length).toBeGreaterThan(
      0,
    );
    expect(screen.queryByText("Dynamic Programming")).not.toBeInTheDocument();
  });

  it("opens a new draft with preselected course on create action", async () => {
    renderPage("/education?tab=responsi&course=Calculus&action=create");

    expect(
      screen.getByRole("heading", { name: "Document" }),
    ).toBeInTheDocument();
    expect(await screen.findByRole("textbox", { name: "Summary content" }))
      .toHaveTextContent("Calculus");
  });

  it("loads stored Markdown and metadata directly from the summary URL", async () => {
    renderPage("/education/summaries/dynamic-programming");
    expect(await screen.findByRole("textbox", { name: "Summary content" })).toHaveTextContent("Stored Markdown");
    expect(screen.getByLabelText("Title")).toHaveValue("Dynamic Programming");
    expect(screen.queryByRole("tablist")).not.toBeInTheDocument();
  });

  it("does not open an editable fallback for a missing summary", () => {
    renderPage("/education/summaries/missing");
    expect(screen.getByRole("alert")).toHaveTextContent("Summary not found.");
    expect(screen.queryByRole("button", { name: "Save draft" })).not.toBeInTheDocument();
  });

  it("calls create course mutation when submitting add course form", async () => {
    renderPage();

    fireEvent.click(screen.getByRole("tab", { name: "Course Groups" }));
    fireEvent.click(screen.getByRole("button", { name: "Add course" }));

    fireEvent.change(screen.getByLabelText("Course name"), {
      target: { value: "Linear Algebra" },
    });
    fireEvent.change(screen.getByLabelText("Course code"), {
      target: { value: "MA-201" },
    });

    fireEvent.click(screen.getByRole("button", { name: "Add course" }));

    expect(mockCreate).toHaveBeenCalledWith({
      name: "Linear Algebra",
      code: "MA-201",
      description: null,
    });
  });

  it("calls update course mutation when editing a course", async () => {
    renderPage();

    fireEvent.click(screen.getByRole("tab", { name: "Course Groups" }));
    fireEvent.click(
      screen.getByRole("button", { name: "Edit Algorithm & Programming" }),
    );

    fireEvent.change(screen.getByLabelText("Course name"), {
      target: { value: "Algorithm & Programming Advanced" },
    });

    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    expect(mockUpdate).toHaveBeenCalledWith({
      id: "algorithm-programming",
      name: "Algorithm & Programming Advanced",
      code: "CS-101",
      description: null,
    });
  });
  it("saves responsi draft in workspace via mutation", async () => {
    renderPage();

    fireEvent.click(
      screen.getByRole("link", { name: "Dynamic Programming" }),
    );
    const editor = await screen.findByRole("textbox", { name: "Summary content" });
    fireEvent.paste(editor, { clipboardData: {
      getData: (type: string) => type === "text/html" ? "<p><strong>Verified Markdown</strong></p>" : "",
    } });
    fireEvent.click(screen.getByRole("button", { name: "Save draft" }));

    expect(mockUpdateResponsi).toHaveBeenCalledWith(
      expect.objectContaining({
        id: "dynamic-programming",
        title: "Dynamic Programming",
        content: expect.stringContaining("**Verified Markdown**"),
      }),
    );
  });

  const withAccess = async (names: string[], test: () => Promise<void>) => {
    const original = [...permissions];
    permissions.splice(0, permissions.length, ...names);
    try {
      await test();
    } finally {
      permissions.splice(0, permissions.length, ...original);
      mockSummaryDetails.mockReset();
    }
  };
  const summaryUrl = "/education/summaries/dynamic-programming";

  it("offers Create to people who can only edit summaries", () =>
    withAccess(["edit_education_summary"], async () => {
      renderPage("/education");
      expect(screen.getByRole("link", { name: "Create summary" })).toBeInTheDocument();
    }));

  it("limits a Responsi Editor to summaries, with create but no publish", () =>
    withAccess(["edit_responsi"], async () => {
      mockSummaryDetails.mockReturnValue({
        status: "UNDER_REVIEW", approvedById: "reviewer-1", editorIds: ["test-user"],
      });
      const { unmount } = renderPage("/education?tab=videos");
      expect(screen.getByRole("heading", { name: "Summaries" })).toBeInTheDocument();
      expect(screen.queryByRole("tab")).toBeNull();
      expect(screen.queryByRole("button", { name: "Responsi Roles" })).toBeNull();
      expect(screen.getByRole("link", { name: "Create summary" })).toBeInTheDocument();
      unmount();

      renderPage(summaryUrl);
      expect(screen.getByLabelText("Title")).toBeEnabled();
      for (const name of ["Publish summary", "Approve summary", "Archive summary", "Return to draft"])
        expect(screen.queryByRole("button", { name })).toBeNull();
    }));

  it("lets a Responsi Publisher change only the status", () =>
    withAccess(["publish_responsi"], async () => {
      mockSummaryDetails.mockReturnValue({
        status: "UNDER_REVIEW", approvedById: "reviewer-1", editorIds: [],
      });
      renderPage(summaryUrl);
      expect(screen.getByLabelText("Title")).toBeDisabled();
      expect(screen.queryByRole("button", { name: "Save draft" })).toBeNull();
      expect(screen.getByRole("button", { name: "Archive summary" })).toBeEnabled();

      mockUpdateResponsi.mockResolvedValueOnce({ status: "UNDER_REVIEW", approvedById: "reviewer-1" });
      fireEvent.click(screen.getByRole("button", { name: "Return to draft" }));
      fireEvent.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: "Return to draft" }));
      await waitFor(() => expect(mockUpdateResponsi).toHaveBeenLastCalledWith({ id: "dynamic-programming", status: "DRAFT" }));
      await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());

      fireEvent.click((await screen.findAllByRole("button", { name: "Publish summary" }))[0]);
      await waitFor(() => expect(mockUpdateResponsi).toHaveBeenLastCalledWith({ id: "dynamic-programming", status: "PUBLISHED" }));
    }));

  it("refuses to publish while edits are unsaved", async () => {
    mockSummaryDetails.mockReturnValue({ status: "UNDER_REVIEW", approvedById: "reviewer-1" });
    try {
      renderPage(summaryUrl);
      mockUpdateResponsi.mockClear();
      fireEvent.change(screen.getByLabelText("Title"), { target: { value: "Changed" } });
      fireEvent.click(screen.getAllByRole("button", { name: "Publish summary" })[0]);
      expect(mockUpdateResponsi).not.toHaveBeenCalled();
    } finally {
      mockSummaryDetails.mockReset();
    }
  });

  it("asks before leaving a changed new summary, and not an untouched one", async () => {
    const { unmount } = renderPage("/education/summaries/new");
    fireEvent.click(screen.getByRole("link", { name: "Go back" }));
    expect(await screen.findByLabelText("Search summaries")).toBeInTheDocument();
    unmount();

    renderPage("/education/summaries/new");
    fireEvent.change(screen.getByLabelText("Title"), { target: { value: "My notes" } });
    fireEvent.click(screen.getByRole("link", { name: "Go back" }));
    let dialog = await screen.findByRole("alertdialog", { name: "Leave without saving?" });
    fireEvent.click(within(dialog).getByRole("button", { name: "Keep editing" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(screen.getByLabelText("Title")).toHaveValue("My notes");

    fireEvent.click(screen.getByRole("link", { name: "Go back" }));
    dialog = await screen.findByRole("alertdialog", { name: "Leave without saving?" });
    fireEvent.click(within(dialog).getByRole("button", { name: "Leave" }));
    expect(await screen.findByLabelText("Search summaries")).toBeInTheDocument();
  });

  it("offers academic years that existing summaries already use", async () => {
    renderPage();
    fireEvent.click(screen.getByRole("button", { name: /^Filters/ }));
    fireEvent.click(screen.getByRole("combobox", { name: "Filter by academic period" }));
    expect(await screen.findByRole("option", { name: "2021/2022" })).toBeInTheDocument();
  });
});
