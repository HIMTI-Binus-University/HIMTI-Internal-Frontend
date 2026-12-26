import { expect, it } from "vitest";
import { academicYears, currentAcademicYear } from "./academic-years";

it("moves to the next academic year in September, Jakarta time", () => {
  expect(currentAcademicYear(new Date("2027-08-31T16:59:59Z"))).toBe("2026/2027");
  expect(currentAcademicYear(new Date("2027-08-31T17:00:00Z"))).toBe("2027/2028");
  expect(currentAcademicYear(new Date("2028-01-15T00:00:00Z"))).toBe("2027/2028");
});

it("lists every year up to now and keeps years already in use", () => {
  expect(academicYears(["2021/2022", "2026/2027"], new Date("2027-10-01T00:00:00Z"))).toEqual([
    "2027/2028", "2026/2027", "2025/2026", "2024/2025", "2023/2024", "2021/2022",
  ]);
});
