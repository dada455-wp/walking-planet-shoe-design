export type RelaySlot = 'original' | 'new';
export type RelayConfig = { baseUrl: string; apiKey: string; model: string; analysisModel?: string };
export type RelayProfiles = { active: RelaySlot; profiles: Record<RelaySlot, RelayConfig> };
export const emptyRelay = (): RelayConfig => ({ baseUrl: '', apiKey: '', model: 'gpt-image-2' });

function config(value: unknown): RelayConfig {
  const v = value && typeof value === 'object' ? value as Record<string, unknown> : {};
  return { baseUrl: typeof v.baseUrl === 'string' ? v.baseUrl : '', apiKey: typeof v.apiKey === 'string' ? v.apiKey : '', model: typeof v.model === 'string' && v.model ? v.model : 'gpt-image-2', ...(typeof v.analysisModel==='string' && v.analysisModel.trim()?{analysisModel:v.analysisModel.trim()}:{}) };
}

// The top-level fields remain the active configuration for both existing transports.
export function readRelayProfiles(raw: string | null): RelayProfiles {
  const value = raw ? JSON.parse(raw) : {};
  return { active: value?.active === 'new' ? 'new' : 'original', profiles: {
    original: config(value?.profiles?.original ?? value),
    new: config(value?.profiles?.new),
  } };
}

export function serializeRelayProfiles(state: RelayProfiles): string {
  return JSON.stringify({ ...state.profiles[state.active], ...state });
}
