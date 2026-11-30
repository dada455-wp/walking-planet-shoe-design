import type { PartMask } from './part-mask.ts';

export const MATERIAL_MODEL_VERSION = 'material-dino-v5-draft-v1' as const;
export const MATERIAL_MODEL_LABELS = ['leather', 'synthetic-material', 'mesh', 'fabric', 'suede', 'plastic-film', 'rubber', 'foam'] as const;
export type MaterialModelLabel = typeof MATERIAL_MODEL_LABELS[number];
export type MaterialModelBounds = [number, number, number, number];
export type MaterialModelSample = {
  center: [number, number];
  nativeCrop: MaterialModelBounds;
  nativePatchBounds: MaterialModelBounds;
  wideCrop: MaterialModelBounds;
  widePatchBounds: MaterialModelBounds;
  wholePatchBounds: MaterialModelBounds;
};
export type MaterialModelSuggestion = {
  version: typeof MATERIAL_MODEL_VERSION;
  status: 'draft' | 'insufficient';
  rawCandidates: { label: MaterialModelLabel; score: number }[];
  sourceHash: string;
  maskHash: string;
  modelHash: string;
  headHash: string;
  reason: string;
  quality: {
    usable: boolean;
    sourceWidth: number;
    sourceHeight: number;
    maskWidth: number;
    maskHeight: number;
    sampledPoints: number;
    interiorPoints: number;
  };
  samples: MaterialModelSample[];
  uncalibrated: true;
};
export type MaterialModelOptions = { signal?: AbortSignal; onProgress?: (message: string) => void };
export type MaterialModelRequest = { id: number; action: 'suggest'; original: File; mask: PartMask; sourceHash: string; maskHash: string };
export type MaterialModelHead = { version: typeof MATERIAL_MODEL_VERSION; dim: 1152; classes: MaterialModelLabel[]; active: boolean[]; weights: number[] };
export type MaterialModelManifest = {
  version: typeof MATERIAL_MODEL_VERSION;
  model: { sha256: string; bytes: number; file: string };
  head: { sha256: string; bytes: number; file: string };
  input: { size: 224; patch: 14; hidden: 384; tileFraction: 0.65; nativeStride: 192 };
};
