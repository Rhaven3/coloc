// @vitest-environment node
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { roundCorners, scaleGlyphs, withDarkScheme, withoutBackground } from "./svg.ts";

const sample =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">\n' +
  '  <rect class="bg" width="100" height="100" fill="#161b25"/>\n' +
  '  <g id="glyphs"><path class="fg" d="M0 0" fill="#ffffff"/></g>\n' +
  "</svg>\n";
const logo = readFileSync(resolve("assets/logo/logo.svg"), "utf8");
const darkStyle = "<style>@media (prefers-color-scheme: dark){.bg{fill:#ffffff}.fg{fill:#161b25}}</style>";

describe("withDarkScheme", () => {
  it("inserts the dark color scheme right after the opening svg tag", () => {
    const result = withDarkScheme(sample, { bg: "#ffffff", fg: "#161b25" });
    const openingTag = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">';
    expect(result.startsWith(openingTag + darkStyle)).toBe(true);
    expect(result.replace(darkStyle, "")).toBe(sample);
  });

  it("works on the real logo", () => {
    const result = withDarkScheme(logo, { bg: "#ffffff", fg: "#161b25" });
    expect(result).toContain(darkStyle);
    expect(result.replace(darkStyle, "")).toBe(logo);
  });
});

describe("roundCorners", () => {
  it("rounds the background corners", () => {
    expect(roundCorners(sample, 20)).toBe(sample.replace('<rect class="bg" ', '<rect class="bg" rx="20" ry="20" '));
  });

  it("works on the real logo", () => {
    expect(roundCorners(logo, 20)).toContain('<rect class="bg" rx="20" ry="20" width="100" height="100"');
  });

  it("refuses an svg without background", () => {
    expect(() => roundCorners('<svg viewBox="0 0 100 100"></svg>', 20)).toThrow(/bg/);
  });
});

describe("withoutBackground", () => {
  it("removes the background, keeping the glyphs", () => {
    expect(withoutBackground(sample)).toBe(
      sample.replace('  <rect class="bg" width="100" height="100" fill="#161b25"/>\n', ""),
    );
  });

  it("works on the real logo", () => {
    const result = withoutBackground(logo);
    expect(result).not.toContain('class="bg"');
    expect(result).toContain('<g id="glyphs">');
  });

  it("refuses an svg without background", () => {
    expect(() => withoutBackground('<svg viewBox="0 0 100 100"></svg>')).toThrow(/bg/);
  });
});

describe("scaleGlyphs", () => {
  it("scales the glyph group around the center", () => {
    expect(scaleGlyphs(sample, 0.85)).toBe(
      sample.replace('<g id="glyphs">', '<g id="glyphs" transform="translate(50 50) scale(0.85) translate(-50 -50)">'),
    );
  });

  it("works on the real logo", () => {
    expect(scaleGlyphs(logo, 0.85)).toContain(
      '<g id="glyphs" transform="translate(50 50) scale(0.85) translate(-50 -50)">',
    );
  });

  it("refuses an svg without glyph group", () => {
    expect(() => scaleGlyphs('<svg viewBox="0 0 100 100"></svg>', 0.85)).toThrow(/glyphs/);
  });
});
