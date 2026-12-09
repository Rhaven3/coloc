/// <reference types="node" />
// Génère le favicon et les icônes de l'appli dans public/ à partir des sources du logo (assets/logo/).
// À lancer après toute modification du logo, puis committer le résultat : `npm run icons` (Node ≥ 22.18).
import { readFile, writeFile } from "node:fs/promises";
import sharp from "sharp";
import { packIco } from "./icons/ico.ts";
import { roundCorners, scaleGlyphs, withDarkScheme, withoutBackground } from "./icons/svg.ts";

const root = new URL("../", import.meta.url);
const logo = await readFile(new URL("assets/logo/logo.svg", root), "utf8");

// Mêmes couleurs que assets/logo/logo-dark.svg (variante n° 2).
const dark = { bg: "#ffffff", fg: "#161b25" };

// Les SVG font 100 unités : à 72 × size / 100 dpi, ils sont pixellisés directement à la taille voulue, donc nets.
function png(svg: string, size: number): Promise<Buffer> {
  return sharp(Buffer.from(svg), { density: (72 * size) / 100 })
    .resize(size, size)
    .png()
    .toBuffer();
}

async function write(name: string, data: string | Uint8Array): Promise<void> {
  await writeFile(new URL(`public/${name}`, root), data);
  console.log(`public/${name}`);
}

// Dans un onglet, rien n'arrondit l'icône : le favicon a ses propres coins arrondis (20 %, environ 3 px en 16 px).
const favicon = roundCorners(logo, 20);
await write("favicon.svg", withDarkScheme(favicon, dark));
await write(
  "favicon.ico",
  packIco(await Promise.all([16, 32, 48].map(async (size) => ({ size, png: await png(favicon, size) })))),
);
// Icônes d'appli : coins carrés, l'OS les arrondit lui-même (iOS remplirait de noir des coins transparents).
await write("apple-touch-icon.png", await png(logo, 180));
await write("icon-192.png", await png(logo, 192));
await write("icon-512.png", await png(logo, 512));
// Android peut découper l'icône en cercle : les lettres restent dans la zone de sécurité centrale.
await write("icon-maskable-512.png", await png(scaleGlyphs(logo, 0.85), 512));
// Badge de notification (barre d'état Android) : seule la transparence compte, donc pas de fond.
await write("badge-96.png", await png(withoutBackground(logo), 96));
