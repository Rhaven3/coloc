import { describe, expect, it } from "vitest";
import { skin, skins } from "#/shared/components/ui.tsx";

describe("skin", () => {
  it("returns the roommate's skin for a known color", () => {
    expect(skin({ id: 1, name: "Joya", initial: "J", color: "joya" })).toBe(skins.joya);
  });

  it("falls back to the default skin for a color without skin", () => {
    expect(skin({ id: 4, name: "Milo", initial: "M", color: "milo" })).toBe(skins.default);
  });

  it("returns the default skin without roommate", () => {
    expect(skin(undefined)).toBe(skins.default);
    expect(skin(null)).toBe(skins.default);
  });
});
