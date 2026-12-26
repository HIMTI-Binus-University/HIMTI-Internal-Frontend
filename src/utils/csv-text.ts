const startsWith = (bytes: Uint8Array, mark: number[]) =>
  mark.every((byte, index) => bytes[index] === byte);

/**
 * CSV bytes do not say which encoding they use. A UTF-16 file starts with a
 * mark; the rest is UTF-8, or the older Windows encoding Excel uses for plain
 * "CSV" when it is not valid UTF-8. A byte order mark is left out of the text.
 */
export const decodeCsv = (data: ArrayBuffer): string => {
  const bytes = new Uint8Array(data);
  if (startsWith(bytes, [0xff, 0xfe])) return new TextDecoder("utf-16le").decode(data);
  if (startsWith(bytes, [0xfe, 0xff])) return new TextDecoder("utf-16be").decode(data);
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(data);
  } catch {
    return new TextDecoder("windows-1252").decode(data);
  }
};

/** Excel reads a UTF-8 CSV correctly only when it starts with a byte order mark. */
export const withByteOrderMark = async (csv: Blob): Promise<Blob> => {
  const start = new Uint8Array(await csv.slice(0, 3).arrayBuffer());
  return startsWith(start, [0xef, 0xbb, 0xbf])
    ? csv
    : new Blob(["\uFEFF", csv], { type: csv.type });
};
