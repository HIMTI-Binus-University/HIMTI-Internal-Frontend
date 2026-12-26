import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import * as XLSX from "xlsx";

import { CertificateProvider } from "../store";
import UploadPanel from "./UploadPanel";

const NAMES = ["José Müller", "Žofia O’Contoh"];
const CSV = `Name\r\n${NAMES.join("\r\n")}\r\n`;

// Where the older Windows encoding differs from Latin-1.
const WINDOWS_1252: Record<string, number> = { "Ž": 0x8e, "’": 0x92 };
const windows1252 = Uint8Array.from(CSV, (char) => WINDOWS_1252[char] ?? char.charCodeAt(0));
const utf16 = Uint8Array.from(new Uint8Array(Uint16Array.from(`\uFEFF${CSV}`, (char) => char.charCodeAt(0)).buffer));

const xlsx = () => {
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet([["Name"], ...NAMES.map((name) => [name])]));
  return new Uint8Array(XLSX.write(book, { type: "array", bookType: "xlsx" }));
};

it.each([
  ["UTF-8 CSV", "names.csv", new TextEncoder().encode(CSV)],
  ["UTF-8 CSV with a byte order mark", "names.csv", new TextEncoder().encode(`\uFEFF${CSV}`)],
  ["older Windows CSV", "names.csv", windows1252],
  ["UTF-16 CSV", "names.csv", utf16],
  ["XLSX", "names.xlsx", xlsx()],
])("keeps accented names from a %s file", async (_, fileName, bytes) => {
  render(
    <CertificateProvider>
      <UploadPanel />
    </CertificateProvider>,
  );
  fireEvent.change(screen.getByLabelText("Name list file"), {
    target: { files: [new File([bytes], fileName)] },
  });

  await screen.findByText(`Names (${NAMES.length})`);
  expect(screen.getAllByRole("listitem").map((row) => row.lastChild?.textContent)).toEqual(NAMES);
});
