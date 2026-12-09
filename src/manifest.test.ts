// @vitest-environment node
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const manifest = JSON.parse(readFileSync(resolve("public/manifest.webmanifest"), "utf8"));

// Largeur et hauteur d'un PNG, lues dans son en-tête IHDR.
function pngSize(path: string) {
  const png = readFileSync(resolve("public", `.${path}`));
  return `${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`;
}

describe("web app manifest", () => {
  it("installs the app as a standalone app on the whole site", () => {
    expect(manifest).toMatchObject({
      name: "Coloc",
      short_name: "Coloc",
      lang: "fr",
      start_url: "/",
      scope: "/",
      display: "standalone",
      theme_color: "#dee8ef",
      background_color: "#dee8ef",
    });
    expect(manifest.description).toEqual(expect.any(String));
  });

  it("declares the app icons, maskable one included", () => {
    expect(manifest.icons).toEqual([
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ]);
  });

  it("points to icons that exist with the declared size", () => {
    for (const icon of manifest.icons) {
      expect(pngSize(icon.src)).toBe(icon.sizes);
    }
  });
});
