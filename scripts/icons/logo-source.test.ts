// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Les sources du logo doivent pouvoir s'afficher sans police (favicon, icônes) et garder la structure dont dépend le
// script de génération : un fond `.bg`, des lettres `.fg`, le tout dans `<g id="glyphs">` hormis le fond.
const read = (name: string) => readFileSync(new URL(`../../assets/logo/${name}`, import.meta.url), "utf8");

const variants = [
  { file: "logo.svg", bg: "#161b25", fg: "#ffffff" },
  { file: "logo-dark.svg", bg: "#ffffff", fg: "#161b25" },
];

const count = (text: string, needle: string) => text.split(needle).length - 1;
const glyphPath = (svg: string) => /<path class="fg" d="([^"]+)"/.exec(svg)?.[1];

describe.each(variants)("$file", ({ file, bg, fg }) => {
  const svg = read(file);

  it("uses a 100×100 viewBox", () => {
    expect(svg).toContain('viewBox="0 0 100 100"');
  });

  it("draws the letters as paths, without text or font", () => {
    expect(svg).not.toContain("<text");
    expect(svg).not.toContain("font-family");
  });

  it("keeps the structure the icon script relies on", () => {
    expect(count(svg, 'id="glyphs"')).toBe(1);
    expect(count(svg, 'class="bg"')).toBe(1);
    expect(count(svg, 'class="fg"')).toBe(1);
  });

  it("uses the variant's colors", () => {
    expect(svg).toContain(`<rect class="bg" width="100" height="100" fill="${bg}"/>`);
    expect(svg).toMatch(new RegExp(`<path class="fg" d="[^"]+" fill="${fg}"/>`));
    expect(svg).toContain('<circle class="dot" cx="79" cy="62" r="5.5" fill="#2157e4"/>');
  });
});

describe("logo variants", () => {
  it("share the same letter shapes", () => {
    const light = glyphPath(read("logo.svg"));
    expect(light).toBeTruthy();
    expect(glyphPath(read("logo-dark.svg"))).toBe(light);
  });
});
