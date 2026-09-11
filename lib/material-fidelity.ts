export type PorousRecolorMetrics = {
  shoePixels: number;
  porousPixels: number;
  porousPixelRatio: number;
  strongChangedRatio: number;
  porousCells: number;
  broadlyChangedCells: number;
  broadlyChangedCellRatio: number;
};

const white = (pixels: ArrayLike<number>, offset: number) =>
  pixels[offset] > 242 && pixels[offset + 1] > 242 && pixels[offset + 2] > 242;

const luminance = (pixels: ArrayLike<number>, offset: number) =>
  pixels[offset] * 0.2126 + pixels[offset + 1] * 0.7152 + pixels[offset + 2] * 0.0722;

export function measurePorousMaterialRecolor(
  original: ArrayLike<number>,
  candidate: ArrayLike<number>,
  width: number,
  height: number,
): PorousRecolorMetrics {
  const columns = 10, rows = 6;
  const porousByCell = new Uint16Array(columns * rows);
  const changedByCell = new Uint16Array(columns * rows);
  let shoePixels = 0, porousPixels = 0, changedPixels = 0;
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const offset = (y * width + x) * 4;
      if (white(original, offset)) continue;
      shoePixels++;
      const neighborOffsets = [offset - 4, offset + 4, offset - width * 4, offset + width * 4];
      if (neighborOffsets.some(value => white(original, value))) continue;
      const center = luminance(original, offset);
      const texture = neighborOffsets.reduce((sum, value) => sum + Math.abs(center - luminance(original, value)), 0) / neighborOffsets.length;
      if (texture < 8) continue;
      porousPixels++;
      const cellX = Math.min(columns - 1, Math.floor(x * columns / width));
      const cellY = Math.min(rows - 1, Math.floor(y * rows / height));
      const cell = cellY * columns + cellX;
      porousByCell[cell]++;
      const red = original[offset] - candidate[offset];
      const green = original[offset + 1] - candidate[offset + 1];
      const blue = original[offset + 2] - candidate[offset + 2];
      if (Math.sqrt(red * red + green * green + blue * blue) < 55) continue;
      changedPixels++;
      changedByCell[cell]++;
    }
  }
  let porousCells = 0, broadlyChangedCells = 0;
  for (let index = 0; index < porousByCell.length; index++) {
    if (porousByCell[index] < 5) continue;
    porousCells++;
    if (changedByCell[index] / porousByCell[index] >= 0.5) broadlyChangedCells++;
  }
  return {
    shoePixels,
    porousPixels,
    porousPixelRatio: shoePixels ? porousPixels / shoePixels : 0,
    strongChangedRatio: porousPixels ? changedPixels / porousPixels : 0,
    porousCells,
    broadlyChangedCells,
    broadlyChangedCellRatio: porousCells ? broadlyChangedCells / porousCells : 0,
  };
}

export function hasBroadPorousMaterialRecolor(metrics: PorousRecolorMetrics) {
  // Texture alone cannot reliably distinguish mesh from stitched leather or TPU.
  // Moderate scores remain for human review; only near-whole, spatially broad
  // recoloring is certain enough to reject automatically.
  return metrics.porousPixelRatio >= 0.06
    && metrics.porousCells >= 4
    && metrics.strongChangedRatio >= 0.7
    && metrics.broadlyChangedCellRatio >= 0.7;
}
