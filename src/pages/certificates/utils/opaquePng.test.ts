import { crc32, inflateSync } from "node:zlib";
import jsPDF from "jspdf";
import { describe, expect, it } from "vitest";

import { encodeOpaquePng, storeOpaquePngs } from "./opaquePng";

const WIDTH = 7;
const HEIGHT = 5;
// Repeats, ramps and jumps, so more than one filter is used.
const data = new Uint8ClampedArray(WIDTH * HEIGHT * 4).map((_, i) =>
  i % 4 === 3 ? 255 : (i * i * 31 + (i >> 5) * 97) % 256,
);
const image = { data, width: WIDTH, height: HEIGHT } as ImageData;

const readChunks = (png: Uint8Array) => {
  const buffer = Buffer.from(png);
  const chunks: Record<string, Buffer> = {};
  for (let at = 8; at < buffer.length; ) {
    const size = buffer.readUInt32BE(at);
    const type = buffer.toString("latin1", at + 4, at + 8);
    chunks[type] = buffer.subarray(at + 8, at + 8 + size);
    expect(buffer.readUInt32BE(at + 8 + size)).toBe(
      crc32(buffer.subarray(at + 4, at + 8 + size)),
    );
    at += size + 12;
  }
  return chunks;
};

/** Undoes the PNG row filters as the specification describes them. */
const unfilter = (rows: Buffer) => {
  const size = WIDTH * 3;
  const out = new Uint8Array(size * HEIGHT);
  for (let y = 0; y < HEIGHT; y++) {
    const filter = rows[y * (size + 1)];
    for (let i = 0; i < size; i++) {
      const a = i >= 3 ? out[y * size + i - 3] : 0;
      const b = y > 0 ? out[(y - 1) * size + i] : 0;
      const c = i >= 3 && y > 0 ? out[(y - 1) * size + i - 3] : 0;
      const p = a + b - c;
      const [pa, pb, pc] = [Math.abs(p - a), Math.abs(p - b), Math.abs(p - c)];
      const paeth = pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      const predicted = [0, a, b, (a + b) >> 1, paeth][filter];
      out[y * size + i] = rows[y * (size + 1) + 1 + i] + predicted;
    }
  }
  return out;
};

describe("encodeOpaquePng", () => {
  it("keeps every pixel exactly", async () => {
    const { IHDR, IDAT } = readChunks(await encodeOpaquePng(image));
    expect([IHDR.readUInt32BE(0), IHDR.readUInt32BE(4), IHDR[8], IHDR[9]]).toEqual([
      WIDTH, HEIGHT, 8, 2,
    ]);
    expect([...unfilter(inflateSync(IDAT))]).toEqual([...data.filter((_, i) => i % 4 !== 3)]);
  });

  it("goes into a PDF as it is, without a transparency mask", async () => {
    const png = await encodeOpaquePng(image);
    const pdf = storeOpaquePngs(new jsPDF({ compress: true }));
    pdf.addImage(png, "PNG", 0, 0, WIDTH, HEIGHT, "sample");
    const output = pdf.output();
    expect(output).toContain(readChunks(png).IDAT.toString("latin1"));
    expect(output).not.toContain("/SMask");
  });
});
