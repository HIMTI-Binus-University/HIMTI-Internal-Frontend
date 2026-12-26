import { AxiosError, type AxiosResponse } from "axios";
import { describe, expect, it } from "vitest";

import {
  formatUrlCreatedAt,
  getLinkFormErrors,
  linkErrorMessage,
  toTargetUrl,
  validateLinkForm,
} from "./url-shortener";

describe("formatUrlCreatedAt", () => {
  it("formats UTC timestamps in Jakarta time", () => {
    expect(formatUrlCreatedAt("2026-07-10T18:46:51.887Z")).toBe(
      "11 Jul 2026, 01.46 WIB",
    );
  });

  it("returns a safe fallback for missing or invalid timestamps", () => {
    expect(formatUrlCreatedAt()).toBe("Date unavailable");
    expect(formatUrlCreatedAt("not-a-date")).toBe("Date unavailable");
  });
});

const failure = (status: number, data: unknown) =>
  new AxiosError("failed", undefined, undefined, undefined, {
    status,
    data,
  } as AxiosResponse);

describe("toTargetUrl", () => {
  it.each([
    ["https://www.example.com/page", "https://www.example.com/page"],
    ["http://WWW.Example.com", "http://WWW.Example.com"],
    ["  www.example.com/a?b=c#d ", "https://www.example.com/a?b=c#d"],
    ["example.com:8080/x", "https://example.com:8080/x"],
    ["ftp://example.com", "ftp://example.com"],
    ["", ""],
  ])("turns %j into %j", (input, expected) => {
    expect(toTargetUrl(input)).toBe(expected);
  });
});

describe("link form errors", () => {
  it("catches missing and invalid values", () => {
    expect(validateLinkForm({ originalUrl: "", shortCode: "" })).toEqual({
      originalUrl: "Target link is required",
      shortCode: "Short code is required",
    });
    expect(
      validateLinkForm({ originalUrl: "https://a.id", shortCode: "a-b" }),
    ).toEqual({ shortCode: "Use only letters and numbers" });
  });

  it("says when a short code is taken", () => {
    const cause = failure(409, {
      code: "DUPLICATE_RESOURCE",
      message: "Duplicate field value: Data already exists",
    });
    expect(getLinkFormErrors(cause)).toEqual({
      shortCode: "This short code is already taken. Try another one.",
    });
  });

  it("reads field errors from both backend formats", () => {
    expect(
      getLinkFormErrors(
        failure(400, {
          errors: {
            _errors: [],
            originalUrl: { _errors: ["Invalid URL format"] },
            expiresAt: { _errors: ["Expiration date cannot be in the past"] },
          },
        }),
      ),
    ).toEqual({
      originalUrl: "Invalid URL format",
      form: "Expiration date cannot be in the past",
    });
    expect(
      getLinkFormErrors(
        failure(400, {
          errors: [{ path: ["shortCode"], message: "Too short" }],
        }),
      ),
    ).toEqual({ shortCode: "Too short" });
  });

  it("uses the backend reason but hides internal server errors", () => {
    expect(
      linkErrorMessage(failure(409, { message: "Archived" }), "Fallback"),
    ).toBe("Archived");
    expect(
      linkErrorMessage(failure(500, { message: "stack" }), "Fallback"),
    ).toBe("Fallback");
    expect(linkErrorMessage(new AxiosError("Network"), "Fallback")).toMatch(
      /Could not reach the server/,
    );
  });
});
