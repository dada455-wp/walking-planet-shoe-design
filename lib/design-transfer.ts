export type DesignTransferMetrics = {
  shoePixels: number;
  changedRatio: number;
  strongChangedRatio: number;
  meanChannelDifference: number;
};

export function measureVisibleDesignTransfer(
  reference: Uint8ClampedArray,
  candidate: Uint8ClampedArray,
  width: number,
  height: number,
): DesignTransferMetrics {
  if (width < 1 || height < 1 || reference.length !== candidate.length || reference.length < width * height * 4)
    return { shoePixels: 0, changedRatio: 0, strongChangedRatio: 0, meanChannelDifference: 0 };
  let shoePixels = 0;
  let changed = 0;
  let strongChanged = 0;
  let channelDifference = 0;
  for (let index = 0; index < width * height; index++) {
    const offset = index * 4;
    const white = reference[offset] > 244 && reference[offset + 1] > 244 && reference[offset + 2] > 244;
    if (white || reference[offset + 3] < 128) continue;
    shoePixels++;
    const difference = Math.abs(reference[offset] - candidate[offset])
      + Math.abs(reference[offset + 1] - candidate[offset + 1])
      + Math.abs(reference[offset + 2] - candidate[offset + 2]);
    channelDifference += difference / 3;
    if (difference > 75) changed++;
    if (difference > 135) strongChanged++;
  }
  return {
    shoePixels,
    changedRatio: shoePixels ? changed / shoePixels : 0,
    strongChangedRatio: shoePixels ? strongChanged / shoePixels : 0,
    meanChannelDifference: shoePixels ? channelDifference / shoePixels : 0,
  };
}

export function hasVisibleDesignTransfer(metrics: DesignTransferMetrics) {
  return metrics.shoePixels > 0
    && (metrics.strongChangedRatio >= 0.035
      || (metrics.changedRatio >= 0.09 && metrics.meanChannelDifference >= 12));
}
