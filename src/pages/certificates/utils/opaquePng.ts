import type jsPDF from "jspdf";

const SIGNATURE = [137, 80, 78, 71, 13, 10, 26, 10];
const CHANNELS = 3;

const crc32 = (bytes: Uint8Array) => {
  let crc = ~0;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  return ~crc >>> 0;
};

const chunk = (type: string, data: Uint8Array) => {
  const bytes = new Uint8Array(data.length + 12);
  const view = new DataView(bytes.buffer);
  view.setUint32(0, data.length);
  bytes.set(new TextEncoder().encode(type), 4);
  bytes.set(data, 8);
  view.setUint32(data.length + 8, crc32(bytes.subarray(4, data.length + 8)));
  return bytes;
};

/** PNG "Paeth" predictor: whichever neighbour is closest to left + up - corner. */
const paeth = (left: number, up: number, corner: number) => {
  const toLeft = Math.abs(up - corner);
  const toUp = Math.abs(left - corner);
  const toCorner = Math.abs(left + up - 2 * corner);
  if (toLeft <= toUp && toLeft <= toCorner) return left;
  return toUp <= toCorner ? up : corner;
};

/** Filtered RGB rows: each keeps the PNG filter (sub, up or paeth) that packs best. */
const filterRows = ({ data, width, height }: ImageData) => {
  const rowSize = width * CHANNELS;
  const rows = new Uint8Array((rowSize + 1) * height);
  // One empty pixel on the left, and an empty row before the first one.
  let previous = new Uint8Array(rowSize + CHANNELS);
  let current = new Uint8Array(rowSize + CHANNELS);
  const candidates = [1, 2, 4].map((filter) => {
    const row = new Uint8Array(rowSize + 1);
    row[0] = filter;
    return row;
  });
  const [sub, up, paethRow] = candidates;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const source = (y * width + x) * 4;
      const target = (x + 1) * CHANNELS;
      current[target] = data[source];
      current[target + 1] = data[source + 1];
      current[target + 2] = data[source + 2];
    }

    const cost = [0, 0, 0];
    for (let i = 0; i < rowSize; i++) {
      const value = current[i + CHANNELS];
      const left = current[i];
      const above = previous[i + CHANNELS];
      sub[i + 1] = value - left;
      up[i + 1] = value - above;
      paethRow[i + 1] = value - paeth(left, above, previous[i]);
      cost[0] += Math.min(sub[i + 1], 256 - sub[i + 1]);
      cost[1] += Math.min(up[i + 1], 256 - up[i + 1]);
      cost[2] += Math.min(paethRow[i + 1], 256 - paethRow[i + 1]);
    }

    rows.set(candidates[cost.indexOf(Math.min(...cost))], y * (rowSize + 1));
    [previous, current] = [current, previous];
  }

  return rows;
};

/**
 * Lossless RGB PNG of fully opaque pixels. Browsers export canvases with an
 * alpha channel, which jsPDF has to unpack and compress again in JavaScript for
 * every document. `storeOpaquePngs` lets it store these as they are.
 */
export const encodeOpaquePng = async (image: ImageData): Promise<Uint8Array> => {
  const header = new Uint8Array(13);
  const view = new DataView(header.buffer);
  view.setUint32(0, image.width);
  view.setUint32(4, image.height);
  header.set([8, 2], 8); // 8 bits per channel, RGB

  const deflated = new Response(filterRows(image)).body!.pipeThrough(
    new CompressionStream("deflate"),
  );
  const parts = [
    new Uint8Array(SIGNATURE),
    chunk("IHDR", header),
    chunk("IDAT", new Uint8Array(await new Response(deflated).arrayBuffer())),
    chunk("IEND", new Uint8Array()),
  ];
  return new Uint8Array(await new Blob(parts).arrayBuffer());
};

interface PdfImageTools {
  __addimage__: { arrayBufferToBinaryString: (bytes: Uint8Array) => string };
}

/**
 * Makes a document store PNGs from `encodeOpaquePng` without unpacking them;
 * jsPDF would compress each one again, which takes far longer than the rest of
 * the page. PDF reads the same filtered, deflated rows as PNG. The document can
 * no longer take any other PNG.
 */
export const storeOpaquePngs = (pdf: jsPDF): jsPDF =>
  Object.assign(pdf, {
    processPNG(this: PdfImageTools, png: Uint8Array, index: number, alias: string) {
      // Signature (8), IHDR chunk (25), then the IDAT size (4), type (4) and data.
      const view = new DataView(png.buffer, png.byteOffset, png.byteLength);
      const width = view.getUint32(16);
      return {
        alias,
        index,
        width,
        height: view.getUint32(20),
        data: this.__addimage__.arrayBufferToBinaryString(
          png.subarray(41, 41 + view.getUint32(33)),
        ),
        filter: "FlateDecode",
        decodeParameters: `/Predictor 15 /Colors ${CHANNELS} /BitsPerComponent 8 /Columns ${width}`,
        colorSpace: "DeviceRGB",
        bitsPerComponent: 8,
      };
    },
  });
