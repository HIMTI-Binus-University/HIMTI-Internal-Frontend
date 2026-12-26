import { describe, expect, it } from "vitest";

import { decodeCsv, withByteOrderMark } from "./csv-text";

const TEXT = "Name\r\nŽofia O’Contoh";
const utf16 = (littleEndian: boolean) => {
  const view = new DataView(new ArrayBuffer((TEXT.length + 1) * 2));
  [...`\uFEFF${TEXT}`].forEach((char, index) =>
    view.setUint16(index * 2, char.charCodeAt(0), littleEndian),
  );
  return view.buffer;
};

describe("decodeCsv", () => {
  it.each([
    ["little-endian UTF-16", utf16(true)],
    ["big-endian UTF-16", utf16(false)],
    ["UTF-8", new TextEncoder().encode(TEXT).buffer],
  ])("reads %s", (_, data) => expect(decodeCsv(data as ArrayBuffer)).toBe(TEXT));
});

describe("withByteOrderMark", () => {
  const csv = 'id,name\n"u1","José Müller"';

  it.each([
    ["adds the missing mark", csv],
    ["keeps an existing mark", `\uFEFF${csv}`],
  ])("%s, exactly once", async (_, text) => {
    const file = await withByteOrderMark(new Blob([text], { type: "text/csv" }));
    const data = await file.arrayBuffer();

    expect([...new Uint8Array(data).subarray(0, 4)]).toEqual([0xef, 0xbb, 0xbf, 0x69]);
    expect(file.type).toBe("text/csv");
    expect(decodeCsv(data)).toBe(csv);
  });
});
