import { describe, expect, it } from "vitest";

import { requestTimeout } from "./api-client";

describe("requestTimeout", () => {
  it.each([
    ["/api/users", 10_000],
    ["/api/users/export", 120_000],
    ["/api/himti-kit/resources/bulk-import", 120_000],
    ["/api/users/exporter", 10_000],
  ])("gives %s %i ms", (url, expected) => {
    expect(requestTimeout(url)).toBe(expected);
  });
});
