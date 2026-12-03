//  @ts-check

/**
 * Convention de l'écosystème React (défaut de Prettier) : 2 espaces ; points-virgules et guillemets doubles comme le
 * code existant ; 120 colonnes comme colocapi-v2.
 * endOfLine "auto" : le dépôt stocke du LF, mais git le convertit en CRLF sur Windows (core.autocrlf).
 *
 * @type {import('prettier').Config}
 */
const config = {
  printWidth: 120,
  trailingComma: "all",
  endOfLine: "auto",
};

export default config;
