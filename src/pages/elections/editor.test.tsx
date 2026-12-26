import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, expect, test, vi } from "vitest";

import apiClient from "@/config/api-client";
import ElectionEditorPage from "./editor";

vi.mock("@/components/Utils", async (original) => ({
  ...(await original<object>()),
  PageLayout: ({ children }: { children: React.ReactNode }) => (
    <main>{children}</main>
  ),
}));

afterEach(() => vi.restoreAllMocks());

const renderPage = () =>
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <MemoryRouter initialEntries={["/elections/election-1/edit"]}>
        <Routes>
          <Route
            path="/elections/:electionId/edit"
            element={<ElectionEditorPage />}
          />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );

test("the edit page never offers an empty form while the election loads", async () => {
  let finish!: (result: unknown) => void;
  vi.spyOn(apiClient, "get").mockImplementation(
    () =>
      new Promise((resolve) => {
        finish = resolve;
      }),
  );
  renderPage();
  expect(await screen.findByRole("status")).toHaveTextContent("Loading election");
  expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  finish({ data: { data: { id: "election-1", status: "DRAFT", title: "HIMTI Election" } } });
  expect(await screen.findByLabelText("Title *")).toHaveValue("HIMTI Election");
});

test("the edit page offers a retry when the election cannot be loaded", async () => {
  vi.spyOn(apiClient, "get").mockRejectedValue(new Error("offline"));
  renderPage();
  expect(await screen.findByRole("button", { name: "Try again" })).toBeEnabled();
  expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
});
