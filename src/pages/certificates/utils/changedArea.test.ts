import { describe, expect, it } from "vitest";

import { findChangedArea } from "./changedArea";

const WIDTH = 5;
const blank = () => new Uint32Array(WIDTH * 4);

describe("findChangedArea", () => {
  it("returns null when nothing changed", () => {
    expect(findChangedArea(blank(), blank(), WIDTH)).toBeNull();
  });

  it("covers every changed pixel, wherever each row starts and ends", () => {
    const after = blank();
    after[1 * WIDTH + 3] = 1;
    after[2 * WIDTH + 1] = 1;
    expect(findChangedArea(blank(), after, WIDTH)).toEqual({ x: 1, y: 1, width: 3, height: 2 });
  });

  it("reaches the image edges", () => {
    const after = blank();
    after[0] = 1;
    after[after.length - 1] = 1;
    expect(findChangedArea(blank(), after, WIDTH)).toEqual({ x: 0, y: 0, width: 5, height: 4 });
  });
});
