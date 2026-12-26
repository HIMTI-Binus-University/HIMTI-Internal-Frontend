import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import RedirectLoadingPage from ".";

const queries = vi.hoisted(() => ({ useGetUrlByShortCode: vi.fn() }));
vi.mock("@/api/url-shortener/queries", () => queries);

const openLink = (originalUrl: string) => {
  queries.useGetUrlByShortCode.mockReturnValue({ data: { originalUrl } });
  render(
    <MemoryRouter initialEntries={["/link/abc"]}>
      <Routes>
        <Route path="/link/:shortCode" element={<RedirectLoadingPage />} />
      </Routes>
    </MemoryRouter>,
  );
};

describe("RedirectLoadingPage", () => {
  const location = { href: "" };

  beforeEach(() => {
    vi.useFakeTimers();
    location.href = "";
    vi.stubGlobal("location", location);
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it.each(["https://example.com/a", "http://example.com/a"])("opens %s", (url) => {
    openLink(url);
    vi.advanceTimersByTime(2000);

    expect(location.href).toBe(url);
  });

  it.each(["javascript:alert(1)", "data:text/html,test", "example.com"])(
    "shows an error instead of opening %s",
    (url) => {
      openLink(url);
      vi.advanceTimersByTime(5000);

      expect(location.href).toBe("");
      expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Link Error");
    },
  );
});
