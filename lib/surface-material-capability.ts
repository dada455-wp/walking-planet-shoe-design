/** Planning permission only. Every layer must still match the original photo. */
export type SurfaceMaterialCapability = 'solid' | 'layered' | 'limited' | 'none';
const upperSurfaces = new Set(['toe', 'forefoot', 'midfoot', 'quarter', 'heel']);
const solidUpper = new Set(['leather', 'synthetic', 'woven', 'film', 'rubber']);
const limitedUpper = new Set(['mesh', 'knit', 'suede']);

/** Global upper leather never supplies a sidewall carrier; only a region scope can. */
export function scopedSurfaceMaterials(materials:readonly string[],surface:string,surfaceMaterials?:Record<string,readonly string[]>):readonly string[]{
  return surfaceMaterials?.[surface]||(surface==='sidewall'?materials.filter(id=>id!=='leather'):materials);
}

/** Composite grants conditional use of existing solid layers, not a solid mesh canvas. */
export function surfaceMaterialCapability(materials: readonly string[], surface: string): SurfaceMaterialCapability {
  // Leather here means a separately drawn, confirmed non-ground sidewall inset.
  // Request/position guards must establish that carrier; a material list cannot.
  if (surface === 'sidewall') return materials.some(id => id === 'foam' || id === 'rubber' || id === 'leather') ? 'solid' : 'none';
  if (!upperSurfaces.has(surface)) return 'none';
  if (materials.some(id => solidUpper.has(id))) return 'solid';
  if (materials.includes('composite')) return 'layered';
  return materials.some(id => limitedUpper.has(id)) ? 'limited' : 'none';
}

export function allowsBroadSurfaceDesign(materials: readonly string[], surface: string): boolean {
  const capability = surfaceMaterialCapability(materials, surface);
  return capability === 'solid' || capability === 'layered';
}
