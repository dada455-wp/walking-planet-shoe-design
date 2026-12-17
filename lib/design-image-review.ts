/** Compare where the generated design changed the same original shoe.
 * Palette changes alone should not turn one thumbnail composition into two.
 * This is a conservative review signal, never proof of aesthetic quality.
 */
export type DesignChangeSignature = { cells: number[]; changedShare: number };

const COLUMNS = 18;
const ROWS = 8;

export function designChangeSignature(
  original: ArrayLike<number>, generated: ArrayLike<number>, width: number, height: number,
): DesignChangeSignature | undefined {
  if (width < 40 || height < 25 || original.length !== width * height * 4 || generated.length !== original.length) return undefined;
  let minX = width, maxX = -1, minY = height, maxY = -1;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const offset = (y * width + x) * 4;
    if (original[offset + 3] < 128 || Math.min(original[offset], original[offset + 1], original[offset + 2]) > 228) continue;
    minX = Math.min(minX, x); maxX = Math.max(maxX, x);
    minY = Math.min(minY, y); maxY = Math.max(maxY, y);
  }
  if (maxX - minX < 20 || maxY - minY < 12) return undefined;
  // The ground-contact outsole is fixed, and must not dominate upper-design comparison.
  const upperBottom = minY + Math.floor((maxY - minY) * .81);
  const sums = Array(COLUMNS * ROWS).fill(0) as number[];
  const totals = Array(COLUMNS * ROWS).fill(0) as number[];
  let changed = 0, sampled = 0;
  for (let y = minY; y <= upperBottom; y++) for (let x = minX; x <= maxX; x++) {
    const offset = (y * width + x) * 4;
    const column = Math.min(COLUMNS - 1, Math.floor((x - minX) * COLUMNS / (maxX - minX + 1)));
    const row = Math.min(ROWS - 1, Math.floor((y - minY) * ROWS / (upperBottom - minY + 1)));
    const index = row * COLUMNS + column;
    const r = Math.abs(original[offset] - generated[offset]);
    const g = Math.abs(original[offset + 1] - generated[offset + 1]);
    const b = Math.abs(original[offset + 2] - generated[offset + 2]);
    const isChanged = Math.max(r, g, b) >= 27 && r + g + b >= 48 ? 1 : 0;
    sums[index] += isChanged;
    totals[index]++;
    changed += isChanged;
    sampled++;
  }
  return { cells: sums.map((value, index) => totals[index] ? value / totals[index] : 0), changedShare: sampled ? changed / sampled : 0 };
}

export function designChangeSimilarity(left: DesignChangeSignature, right: DesignChangeSignature): number {
  if (left.cells.length !== COLUMNS * ROWS || right.cells.length !== left.cells.length || left.changedShare < .015 || right.changedShare < .015) return 0;
  let intersection = 0, union = 0, dot = 0, lengthLeft = 0, lengthRight = 0;
  for (let index = 0; index < left.cells.length; index++) {
    const a = left.cells[index] < .035 ? 0 : left.cells[index];
    const b = right.cells[index] < .035 ? 0 : right.cells[index];
    intersection += Math.min(a, b); union += Math.max(a, b);
    dot += a * b; lengthLeft += a * a; lengthRight += b * b;
  }
  if (!union || !lengthLeft || !lengthRight) return 0;
  return .6 * intersection / union + .4 * dot / Math.sqrt(lengthLeft * lengthRight);
}

export function isRepeatedThumbnailComposition(left: DesignChangeSignature, right: DesignChangeSignature): boolean {
  return designChangeSimilarity(left, right) >= .88;
}
