// @vitest-environment node
import { describe, expect, it } from "vitest";
import { packIco } from "./ico.ts";

describe("packIco", () => {
  const ico = packIco([
    { size: 16, png: new Uint8Array([1, 2, 3]) },
    { size: 256, png: new Uint8Array([4, 5, 6, 7, 8]) },
  ]);
  const view = new DataView(ico.buffer, ico.byteOffset, ico.byteLength);

  it("writes an icon header with the image count", () => {
    expect([...ico.subarray(0, 6)]).toEqual([0, 0, 1, 0, 2, 0]);
  });

  it("describes the first image", () => {
    expect(ico[6]).toBe(16);
    expect(ico[7]).toBe(16);
    expect(view.getUint16(10, true)).toBe(1);
    expect(view.getUint16(12, true)).toBe(32);
    expect(view.getUint32(14, true)).toBe(3);
    expect(view.getUint32(18, true)).toBe(38);
  });

  it("writes 0 as the dimension of a 256 px image", () => {
    expect(ico[22]).toBe(0);
    expect(ico[23]).toBe(0);
    expect(view.getUint32(30, true)).toBe(5);
    expect(view.getUint32(34, true)).toBe(41);
  });

  it("appends the PNG data in order", () => {
    expect([...ico.subarray(38, 41)]).toEqual([1, 2, 3]);
    expect([...ico.subarray(41, 46)]).toEqual([4, 5, 6, 7, 8]);
    expect(ico.length).toBe(46);
  });
});
