// Transformations textuelles des SVG du logo (assets/logo/) : ils ont une structure connue, `.bg` (fond), `.fg`
// (lettres) et `<g id="glyphs">` (lettres et point), vérifiée par logo-source.test.ts.

/** Ajoute au SVG une règle qui applique les couleurs sombres quand le navigateur est en thème sombre. */
export function withDarkScheme(svg: string, dark: { bg: string; fg: string }): string {
  const style = `<style>@media (prefers-color-scheme: dark){.bg{fill:${dark.bg}}.fg{fill:${dark.fg}}}</style>`;
  const openingTagEnd = svg.indexOf(">", svg.indexOf("<svg")) + 1;
  return svg.slice(0, openingTagEnd) + style + svg.slice(openingTagEnd);
}

/** Arrondit les coins du fond ; ils deviennent transparents (favicon dans un onglet). */
export function roundCorners(svg: string, radius: number): string {
  const background = '<rect class="bg" ';
  if (!svg.includes(background)) throw new Error("SVG without .bg background");
  return svg.replace(background, `${background}rx="${radius}" ry="${radius}" `);
}

/** Retire le fond, avec sa ligne : il ne reste que les lettres et le point (badge de notification). */
export function withoutBackground(svg: string): string {
  const background = /[ \t]*<rect class="bg" [^>]*\/>\n?/;
  if (!background.test(svg)) throw new Error("SVG without .bg background");
  return svg.replace(background, "");
}

/** Réduit les lettres et le point autour du centre, le fond restant plein (icône « maskable »). */
export function scaleGlyphs(svg: string, scale: number): string {
  const group = '<g id="glyphs">';
  if (!svg.includes(group)) throw new Error(`SVG without ${group}`);
  return svg.replace(group, `<g id="glyphs" transform="translate(50 50) scale(${scale}) translate(-50 -50)">`);
}
