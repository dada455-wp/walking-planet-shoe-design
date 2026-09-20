import { parseDesignDna, type DesignDna } from './library-dna';
import type { LibraryEntry } from './library-db';

export const supplyPools = ['daily', 'season', 'classic', 'mutation'] as const;
export type SupplyFeatures = {
  placement: string; composition: string; expression: string; finish: string;
  logoStrategy: string; culture: string[]; emotion: string[];
};
export type SupplyCandidate = SupplyFeatures & {
  id: string; name: string; pool: typeof supplyPools[number]; sourceDate: string; season: string;
  sourceLineage: { url: string; title: string; category: string }[];
  colors: DesignDna['colors']; colorRelation: string; colorTension: number;
  trendWeight: number; creativeRisk: number; portability: string; fabricationModes: string[];
  materialFit: string[]; evidence: string;
  attributes: Record<string, string | number | string[]>;
};
export class SupplyError extends Error {
  status: number;
  constructor(message: string, status = 400) { super(message); this.status = status; }
}
const optionalAttributes = new Set(['value', 'temperature', 'saturation', 'reflectivity', 'opacity', 'graphicDensity', 'handpaintDensity', 'substrateResponse', 'patternVisibility', 'containmentZone', 'seriesUseCase', 'seriesConstant']);
function text(value: unknown, label: string, max = 500): string {
  if (typeof value !== 'string' || !value.trim() || value.length > max) throw new SupplyError(`${label}: required text, max ${max}`);
  return value.trim().normalize('NFKC');
}
function list(value: unknown, label: string, max = 12): string[] {
  if (!Array.isArray(value) || value.length > max) throw new SupplyError(`${label}: array, max ${max}`);
  return [...new Set(value.map(v => text(v, label, 200)))].sort();
}
function number(value: unknown, label: string, min: number, max: number) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) throw new SupplyError(`${label}: expected ${min}..${max}`);
  return value;
}
export function validateCandidate(input: unknown): SupplyCandidate {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new SupplyError('candidate must be an object');
  const v = input as Record<string, unknown>;
  const id = text(v.id, 'id', 120), name = text(v.name, 'name', 100);
  const pool = v.pool as SupplyCandidate['pool'];
  if (!supplyPools.includes(pool)) throw new SupplyError('pool: daily / season / classic / mutation');
  const sourceDate = text(v.sourceDate, 'sourceDate', 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(sourceDate) || !Number.isFinite(Date.parse(sourceDate)) || new Date(sourceDate).toISOString().slice(0, 10) !== sourceDate) throw new SupplyError('sourceDate: invalid ISO date');
  if (!Array.isArray(v.sourceLineage) || !v.sourceLineage.length || v.sourceLineage.length > 8) throw new SupplyError('sourceLineage: 1..8 sources required');
  const sourceLineage = v.sourceLineage.map(item => {
    if (!item || typeof item !== 'object') throw new SupplyError('invalid source');
    const s = item as Record<string, unknown>, url = new URL(text(s.url, 'source url', 800));
    if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) throw new SupplyError('source URL must be HTTP(S), without credentials');
    return { url: url.href, title: text(s.title, 'source title', 200), category: text(s.category, 'source category', 100) };
  }).sort((a,b) => a.url.localeCompare(b.url));
  if (!Array.isArray(v.colors) || v.colors.length < 2 || v.colors.length > 8) throw new SupplyError('colors: 2..8 required');
  const colors = v.colors.map(item => {
    if (!item || typeof item !== 'object') throw new SupplyError('invalid color');
    const c = item as Record<string, unknown>, hex = text(c.hex, 'hex', 7).toUpperCase();
    if (!/^#[A-F\d]{6}$/.test(hex)) throw new SupplyError('color requires six digit HEX');
    return { role: text(c.role, 'color role', 50), name: text(c.name, 'color name', 80), hex, percent: number(c.percent, 'percent', 0.01, 100) };
  }).sort((a,b) => b.percent - a.percent || a.hex.localeCompare(b.hex));
  if (Math.abs(colors.reduce((s,c) => s + c.percent, 0) - 100) > 0.01) throw new SupplyError('color percentages must total 100');
  const attributes: SupplyCandidate['attributes'] = {};
  if (v.attributes !== undefined) {
    if (!v.attributes || typeof v.attributes !== 'object' || Array.isArray(v.attributes)) throw new SupplyError('attributes must be an object');
    for (const [key, value] of Object.entries(v.attributes)) {
      if (!optionalAttributes.has(key)) throw new SupplyError(`unsupported attribute: ${key}`);
      attributes[key] = typeof value === 'number' ? number(value, key, 0, 100) : Array.isArray(value) ? list(value, key) : text(value, key);
    }
  }
  // Whitelist the feed shape: it cannot submit rule/category/status/production overrides.
  const allowed = new Set(['id','name','pool','sourceDate','season','sourceLineage','colors','colorRelation','colorTension','trendWeight','creativeRisk','portability','fabricationModes','materialFit','evidence','attributes','placement','composition','expression','finish','logoStrategy','culture','emotion']);
  for (const key of Object.keys(v)) if (!allowed.has(key)) throw new SupplyError(`unsupported candidate field: ${key}`);
  return { id, name, pool, sourceDate, sourceLineage, colors, attributes,
    season: text(v.season, 'season', 100), colorRelation: text(v.colorRelation, 'colorRelation'),
    colorTension: number(v.colorTension, 'colorTension', 1, 5), trendWeight: number(v.trendWeight, 'trendWeight', 0, 1), creativeRisk: number(v.creativeRisk, 'creativeRisk', 0, 1),
    portability: text(v.portability, 'portability'), evidence: text(v.evidence, 'evidence', 1000),
    fabricationModes: list(v.fabricationModes, 'fabricationModes'), materialFit: list(v.materialFit, 'materialFit'),
    placement: text(v.placement, 'placement'), composition: text(v.composition, 'composition'), expression: text(v.expression, 'expression'),
    finish: text(v.finish, 'finish'), logoStrategy: text(v.logoStrategy, 'logoStrategy'), culture: list(v.culture, 'culture'), emotion: list(v.emotion, 'emotion'),
  };
}
export function stable(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stable).join(',')}]`;
  if (value && typeof value === 'object') return `{${Object.entries(value).sort(([a],[b]) => a.localeCompare(b)).map(([k,v]) => `${JSON.stringify(k)}:${stable(v)}`).join(',')}}`;
  return JSON.stringify(value) ?? 'null';
}
export async function fingerprint(value: unknown) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(stable(value)));
  return Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2, '0')).join('');
}

// Controlled bilingual concepts plus token/bigram overlap; no external LLM or name matching.
const concepts: [RegExp, string][] = [
  [/rear[- _]?focal|后跟焦点|后部重心/giu, '后跟重心'], [/front[- _]?focal|前部重心/giu, '前掌重心'],
  [/color[- _]?block(?:ing)?|色块分区|硬边分色/giu, '色块'], [/gradient|渐层|晕染/giu, '渐变'],
  [/matte|哑光|消光/giu, '哑光'], [/gloss(?:y)?|亮光/giu, '亮光'], [/reflective|反射/giu, '反光'],
  [/metallic|金属漆/giu, '金属'], [/high[- _]?contrast|强反差/giu, '高对比'],
  [/tonal|同色系/giu, '同色'], [/outline|外描边/giu, '描边'], [/negative[- _]?space|负空间/giu, '留白'],
  [/clean|简洁/giu, '干净'], [/rebellious|叛逆/giu, '反叛'], [/youth(?:ful)?|年轻/giu, '青年'],
  [/street(?:wear)?|街头文化/giu, '街头'], [/minimal(?:ist)?|极简主义/giu, '极简'],
];
export function semanticText(value: string) {
  let s = value.normalize('NFKC').toLowerCase();
  for (const [pattern, replacement] of concepts) s = s.replace(pattern, replacement);
  return s.replace(/[\s\p{P}\p{S}]/gu, '');
}
function similarity(a: string, b: string) {
  a = semanticText(a); b = semanticText(b);
  if (!a || !b) return a === b ? 1 : 0;
  if (a === b) return 1;
  const grams = (s: string) => new Set(Array.from({ length: Math.max(1,s.length-1) }, (_,i) => s.slice(i,i+2)));
  const x = grams(a), y = grams(b);
  return 2 * [...x].filter(v => y.has(v)).length / (x.size+y.size);
}
function lab(hex: string) {
  const [r,g,b] = [1,3,5].map(i => parseInt(hex.slice(i,i+2),16)/255).map(v => v <= .04045 ? v/12.92 : ((v+.055)/1.055)**2.4);
  const f = (v: number) => v > .008856 ? Math.cbrt(v) : 7.787*v+16/116;
  const x=f((.4124*r+.3576*g+.1805*b)/.95047), y=f(.2126*r+.7152*g+.0722*b), z=f((.0193*r+.1192*g+.9505*b)/1.08883);
  return [116*y-16,500*(x-y),200*(y-z)];
}
function paletteDistance(a: DesignDna['colors'], b: DesignDna['colors']) {
  // Transport color mass, so swapping 70/20 areas is different even with identical HEX values.
  const left=a.map(c=>c.percent), right=b.map(c=>c.percent);
  const pairs=a.flatMap((x,i)=>b.map((y,j)=>({i,j,d:Math.hypot(...lab(x.hex).map((v,k)=>v-lab(y.hex)[k]))}))).sort((x,y)=>x.d-y.d);
  let cost=0;
  for (const {i,j,d} of pairs) { const mass=Math.min(left[i],right[j]); cost+=mass*d/100; left[i]-=mass; right[j]-=mass; }
  return cost;
}
export type Match = { kind: 'EXISTING' | 'VARIANT' | 'NEW' | 'REVIEW'; entry?: LibraryEntry; score: number; paletteDistance: number; reason: string };
type ExtendedDna = DesignDna & { supply?: { features: SupplyFeatures; pool: string; attributes: SupplyCandidate['attributes'] } };
export function matchCandidate(c: SupplyCandidate, entries: LibraryEntry[]): Match {
  const matches: Match[] = [];
  for (const entry of entries) {
    if (['rule','material'].includes(entry.category)) continue;
    const d=entry.designDna as ExtendedDna | undefined;
    if (!d) continue;
    const distance=paletteDistance(c.colors,d.colors);
    if (distance > 13) continue;
    const f=d.supply?.features;
    const dims={
      placement: similarity(c.placement,f?.placement || (d.regionStrategies || []).map(r=>r.region).join(' ')),
      composition: similarity(c.composition,f?.composition || entry.composition),
      expression: similarity(c.expression,f?.expression || d.expression),
      finish: similarity(c.finish,f?.finish || entry.techniques.join(' ')),
      logo: similarity(c.logoStrategy,f?.logoStrategy || d.logoStrategy),
      culture: similarity(c.culture.join(' '),(f?.culture || entry.cultureElements).join(' ')),
      emotion: similarity(c.emotion.join(' '),(f?.emotion || entry.emotion).join(' ')),
    };
    const score=.45*Math.max(0,1-distance/25)+.12*dims.expression+.10*dims.composition+.09*dims.placement+.08*dims.finish+.06*dims.logo+.06*dims.culture+.04*dims.emotion;
    const core=Math.min(dims.expression,dims.composition,dims.finish,dims.logo);
    const attributesMatch=!f || stable(d.supply?.attributes || {})===stable(c.attributes);
    const kind: Match['kind']=distance<=3 && core>=.92 && (dims.placement>=.92 || !f) && dims.culture>=.8 && dims.emotion>=.8 && attributesMatch ? 'EXISTING'
      : distance<=10 && core>=.65 && dims.placement>=.65 && score>=.70 ? 'VARIANT'
      : !f && distance<=4 && Math.max(dims.composition,dims.expression)>=.5 ? 'REVIEW' : 'NEW';
    if (kind!=='NEW') matches.push({kind,entry,score,paletteDistance:distance,reason:`Color mass ΔE=${distance.toFixed(2)}; dimensions=${JSON.stringify(dims)}${kind==='REVIEW' ? '; legacy metadata requires review' : ''}`});
  }
  return matches.sort((a,b)=>b.score-a.score)[0] || {kind:'NEW',score:0,paletteDistance:0,reason:'No sufficiently similar palette + structural expression match'};
}
export function mapCandidate(c: SupplyCandidate, id: string, now: string): LibraryEntry {
  const {placement,composition,expression,finish,logoStrategy,culture,emotion}=c;
  const d: ExtendedDna={
    tier:c.pool==='mutation' ? 'season' : c.pool, aliases:[c.id], sourceCategories:[...new Set(c.sourceLineage.map(s=>s.category))], season:c.season,
    sourceNote:c.sourceLineage.map(s=>s.title).join(' / '), evidence:c.evidence, colors:c.colors, colorRelation:c.colorRelation, colorTension:c.colorTension,
    expression:`${expression}；构图：${composition}；落位关系：${placement}；表面视觉：${finish}`,
    logoStrategy, meaning:[...culture,...emotion].join(' / '), transferability:c.portability,
    production:'仅为视觉参考；原鞋区域、材质、Logo、制作、左右对称与审稿规则完全由网站现有规则决定，不授权改变结构或保护区。',
    commercialTags:[],commercialEvidence:'外部供给候选，商业表现未验证',
    supply:{features:{placement,composition,expression,finish,logoStrategy,culture,emotion},pool:c.pool,attributes:c.attributes},
  };
  if (!parseDesignDna(d)) throw new SupplyError('mapped DNA failed existing schema validation');
  return {id,name:c.name,category:c.pool==='daily' ? 'trend' : 'historical',sourceType:'design-intelligence',status:'active',summary:c.evidence,
    emotion:c.emotion,palette:c.colors.map(x=>`${x.name} ${x.percent}%`),composition:c.composition,techniques:c.fabricationModes,cultureElements:c.culture,materialFit:c.materialFit,
    creativeRisk:c.creativeRisk,trendScore:c.trendWeight*10,sourceUrl:c.sourceLineage[0].url,observedAt:c.sourceDate,designDna:d,createdAt:now,updatedAt:now};
}
