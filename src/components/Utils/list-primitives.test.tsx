import { fireEvent, render, screen } from "@testing-library/react";
import { Users } from "lucide-react";
import { describe, expect, it, vi } from "vitest";

import { EmptyState, PaginationFooter, SearchField } from "./list-primitives";

describe("SearchField", () => {
  it("renders an accessible search input and reports changes", async () => {
    const onChange = vi.fn();
    render(
      <SearchField
        id="memberSearch"
        label="Search members"
        placeholder="Search by name..."
        value=""
        onChange={onChange}
      />,
    );

    fireEvent.change(
      screen.getByRole("textbox", { name: "Search members" }),
      { target: { value: "ana" } },
    );

    expect(onChange).toHaveBeenCalledWith("ana");
    expect(screen.getByRole("textbox")).toHaveClass("pl-10");
  });
});

describe("EmptyState", () => {
  it("shows a consistent icon, title, and description", () => {
    render(
      <EmptyState
        icon={Users}
        title="No users found"
        description="Invite a member or adjust your search."
      />,
    );

    expect(screen.getByRole("heading", { name: "No users found" })).toBeInTheDocument();
    expect(screen.getByText("Invite a member or adjust your search.")).toBeInTheDocument();
  });
});

describe("PaginationFooter", () => {
  it("supports arrow, page, first, and last navigation", () => {
    const onPageChange = vi.fn();
    render(
      <PaginationFooter
        label="Showing 1-10 of 42 users"
        page={3}
        totalPages={5}
        onPageChange={onPageChange}
      />,
    );

    expect(screen.getByRole("navigation", { name: "Pagination" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Page 3" })).toHaveAttribute("aria-current", "page");
    fireEvent.click(screen.getByRole("button", { name: "Page 1" }));
    fireEvent.click(screen.getByRole("button", { name: "Previous page" }));
    fireEvent.click(screen.getByRole("button", { name: "Page 4" }));
    fireEvent.click(screen.getByRole("button", { name: "Next page" }));
    fireEvent.click(screen.getByRole("button", { name: "Page 5" }));

    expect(onPageChange.mock.calls).toEqual([[1], [2], [4], [4], [5]]);
  });

  it("disables arrows at the boundaries and drops them for a single page", () => {
    const props = { label: "Showing 1-10 of 20 users", onPageChange: vi.fn() };
    const { rerender } = render(
      <PaginationFooter {...props} page={1} totalPages={2} />,
    );
    expect(screen.getByRole("button", { name: "Previous page" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Next page" })).toBeEnabled();

    rerender(<PaginationFooter {...props} page={2} totalPages={2} />);
    expect(screen.getByRole("button", { name: "Previous page" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Next page" })).toBeDisabled();

    rerender(<PaginationFooter {...props} page={1} totalPages={1} />);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it.each([
    [1, "1 2 3 4 5 20"],
    [4, "1 2 3 4 5 20"],
    [10, "1 9 10 11 20"],
    [17, "1 16 17 18 19 20"],
    [20, "1 16 17 18 19 20"],
  ])("keeps a steady set of pages around page %i", (page, expected) => {
    render(
      <PaginationFooter label="" page={page} totalPages={20} onPageChange={vi.fn()} />,
    );
    const pages = screen
      .getAllByRole("button", { name: /^Page / })
      .map((button) => button.textContent);
    expect(pages.join(" ")).toBe(expected);
  });
});
