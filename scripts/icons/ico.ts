/**
 * Assemble des PNG carrés dans un fichier .ico (format accepté par tous les navigateurs depuis Windows Vista) :
 * un en-tête de 6 octets, une entrée de 16 octets par image, puis les PNG bruts à la suite.
 */
export function packIco(images: { size: number; png: Uint8Array }[]): Uint8Array {
  const headerSize = 6 + 16 * images.length;
  const ico = new Uint8Array(headerSize + images.reduce((total, image) => total + image.png.length, 0));
  const view = new DataView(ico.buffer);

  view.setUint16(2, 1, true); // type : icône
  view.setUint16(4, images.length, true);

  let offset = headerSize;
  images.forEach((image, index) => {
    const entry = 6 + 16 * index;
    const dimension = image.size >= 256 ? 0 : image.size; // 0 signifie 256
    view.setUint8(entry, dimension);
    view.setUint8(entry + 1, dimension);
    view.setUint16(entry + 4, 1, true); // plans
    view.setUint16(entry + 6, 32, true); // bits par pixel
    view.setUint32(entry + 8, image.png.length, true);
    view.setUint32(entry + 12, offset, true);
    ico.set(image.png, offset);
    offset += image.png.length;
  });

  return ico;
}
