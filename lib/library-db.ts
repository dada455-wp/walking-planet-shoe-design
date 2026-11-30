import { runtimeEnv } from './runtime';
import { createAssetStore, type AssetStore } from './asset-store';
import type { DesignDNA } from './design-dna';
import { parseDesignDna, type DesignDna } from './library-dna';

export type LibraryEntry = {
  id: string;
  name: string;
  category: 'style' | 'theme' | 'trend' | 'culture' | 'material' | 'historical' | 'rule';
  sourceType: string;
  status: 'active' | 'draft' | 'archived';
  summary: string;
  emotion: string[];
  palette: string[];
  composition: string;
  techniques: string[];
  cultureElements: string[];
  materialFit: string[];
  creativeRisk: number;
  trendScore: number;
  sourceUrl?: string;
  imageKey?: string;
  observedAt?: string;
  designDna?: DesignDna;
  designDnaStatus?: 'absent' | 'parsed' | 'invalid';
  createdAt: string;
  updatedAt: string;
  analysis?: { status: string; error: string; updatedAt: string; originalKeys: string[]; designKeys: string[]; dna?: DesignDNA };
};

let assetStoreSingleton: AssetStore | null = null;

export function libraryDb() { return runtimeEnv().DB; }
export function libraryAssets() {
  if (!assetStoreSingleton) assetStoreSingleton = createAssetStore();
  return assetStoreSingleton;
}
export function parseList(value: unknown): string[] {
  if (Array.isArray(value)) return value.map(String).map((item) => item.trim()).filter(Boolean).slice(0, 12);
  if (typeof value !== 'string') return [];
  try { const parsed = JSON.parse(value); if (Array.isArray(parsed)) return parseList(parsed); } catch { /* comma-separated input */ }
  return value.split(/[,，、]/).map((item) => item.trim()).filter(Boolean).slice(0, 12);
}
export function rowToEntry(row: Record<string, unknown>): LibraryEntry {
  const designDna = parseDesignDna(row.design_dna);
  return {
    designDna, designDnaStatus: designDna ? 'parsed' : row.design_dna == null || row.design_dna === '' ? 'absent' : 'invalid',
    id: String(row.id), name: String(row.name), category: String(row.category) as LibraryEntry['category'], sourceType: String(row.source_type), status: String(row.status) as LibraryEntry['status'], summary: String(row.summary || ''),
    emotion: parseList(row.emotion), palette: parseList(row.palette), composition: String(row.composition || ''), techniques: parseList(row.techniques), cultureElements: parseList(row.culture_elements), materialFit: parseList(row.material_fit),
    creativeRisk: Number(row.creative_risk || 0.5), trendScore: Number(row.trend_score || 0), sourceUrl: row.source_url ? String(row.source_url) : undefined, imageKey: row.image_key ? String(row.image_key) : undefined, observedAt: row.observed_at ? String(row.observed_at) : undefined, createdAt: String(row.created_at), updatedAt: String(row.updated_at),
  };
}
