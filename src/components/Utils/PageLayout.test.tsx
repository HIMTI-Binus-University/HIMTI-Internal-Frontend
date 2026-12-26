import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { CalendarDays } from "lucide-react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import PageLayout from "./PageLayout";

const navigateMock = vi.fn();

vi.mock("react-router-dom", async () => {
  const actual =
    await vi.importActual<typeof import("react-router-dom")>(
      "react-router-dom",
    );

  return {
    ...actual,
    useNavigate: () => navigateMock,
  };
});

vi.mock("./Sidebar", () => ({
  default: ({
    id,
    isOpen,
    isCollapsed,
    onToggle,
  }: {
    id: string;
    isOpen: boolean;
    isCollapsed: boolean;
    onToggle: () => void;
  }) => (
    <aside id={id} data-testid="sidebar" data-open={String(isOpen)}>
      <button type="button" aria-expanded={!isCollapsed} onClick={onToggle}>
        {isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
      </button>
    </aside>
  ),
}));

const renderLayout = (path: string, title = "Events", backTo?: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <PageLayout icon={CalendarDays} title={title} backTo={backTo}>
        <p>Page content</p>
      </PageLayout>
    </MemoryRouter>,
  );

describe("PageLayout", () => {
  beforeEach(() => {
    navigateMock.mockClear();
    window.localStorage.removeItem("himti-internal.sidebar-collapsed");
  });

  afterEach(() => {
    cleanup();
  });

  it("renders breadcrumbs from the matching sidebar group and page route", () => {
    renderLayout("/events");

    const breadcrumbs = screen.getByLabelText("Breadcrumb");
    expect(within(breadcrumbs).getByText("Tools")).toBeInTheDocument();
    expect(within(breadcrumbs).getByText("Events")).toBeInTheDocument();
  });

  it("appends the current page title for nested pages under a known route", () => {
    renderLayout("/events/subevent-a/form", "Subevent A Form");

    const breadcrumbs = screen.getByLabelText("Breadcrumb");
    expect(within(breadcrumbs).getByText("Tools")).toBeInTheDocument();
    expect(within(breadcrumbs).getByText("Events")).toBeInTheDocument();
    expect(
      within(breadcrumbs).getByText("Subevent A Form"),
    ).toBeInTheDocument();
  });

  it("navigates to the configured breadcrumb parent", () => {
    renderLayout("/rbac/users", "Users", "/rbac/roles");

    fireEvent.click(screen.getByRole("button", { name: "Go back" }));

    expect(navigateMock).toHaveBeenCalledWith("/rbac/roles");
  });

  it("derives the parent path for nested event breadcrumbs", () => {
    renderLayout(
      "/events/event-a/subevents/subevent-a/forms/form-a",
      "Edit form",
    );

    fireEvent.click(screen.getByRole("button", { name: "Go back" }));

    expect(navigateMock).toHaveBeenCalledWith(
      "/events/event-a/subevents/subevent-a/forms",
    );
  });

  it("goes back to the section from a deeper page without its own parent", () => {
    renderLayout("/education/summaries/new", "Create summary");

    fireEvent.click(screen.getByRole("button", { name: "Go back" }));

    expect(navigateMock).toHaveBeenCalledWith("/education");
  });

  it("disables back navigation when the breadcrumb has no routable parent", () => {
    renderLayout("/events");

    expect(screen.getByRole("button", { name: "Go back" })).toBeDisabled();
    expect(navigateMock).not.toHaveBeenCalled();
  });

  it("constrains the mobile page and content widths to the viewport", () => {
    const { container } = renderLayout("/events");
    const page = container.firstElementChild;
    const main = page?.querySelector("main");

    expect(page).toHaveClass(
      "max-w-full",
      "overflow-x-clip",
      "dashboard-layout",
    );
    expect(main).toHaveClass("w-full", "min-w-0", "max-w-full", "px-4");
    expect(screen.getByText("Page content").parentElement).toHaveClass(
      "min-w-0",
      "max-w-full",
    );
  });

  it("restores the desktop preference when a different page layout mounts", () => {
    const { unmount } = renderLayout("/events");
    const collapse = screen.getByRole("button", { name: "Collapse sidebar" });
    expect(collapse).toHaveAttribute("aria-expanded", "true");
    fireEvent.click(collapse);
    unmount();

    const { container } = renderLayout("/rbac/users", "Users");
    expect(container.firstElementChild).toHaveAttribute(
      "data-sidebar-collapsed",
      "true",
    );
    const expand = screen.getByRole("button", { name: "Expand sidebar" });
    expect(expand).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(expand);
    expect(container.firstElementChild).toHaveAttribute(
      "data-sidebar-collapsed",
      "false",
    );
  });

  it("opens the mobile drawer independently of the desktop preference", () => {
    window.localStorage.setItem("himti-internal.sidebar-collapsed", "true");
    const { container } = renderLayout("/events");
    const trigger = screen.getByRole("button", { name: "Open navigation" });
    const sidebar = screen.getByTestId("sidebar");
    expect(trigger).toHaveAttribute("aria-controls", sidebar.id);
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(sidebar).toHaveAttribute("data-open", "true");
    expect(container.firstElementChild).toHaveAttribute(
      "data-sidebar-collapsed",
      "true",
    );
  });
});
