import {readFileSync} from 'node:fs';
import {parseDesignDna} from '../../lib/library-dna.ts';
const list=x=>Array.isArray(x)?x:JSON.parse(x||'[]');
export const reviewedLibrary=JSON.parse(readFileSync(new URL('../fixtures/live-asset-integration-v428.json',import.meta.url))).completeRows.map(r=>({...r,sourceType:r.source_type,sourceUrl:r.source_url,updatedAt:r.updated_at,createdAt:r.created_at,emotion:list(r.emotion),palette:list(r.palette),techniques:list(r.techniques),cultureElements:list(r.culture_elements),materialFit:list(r.material_fit),creativeRisk:r.creative_risk,trendScore:r.trend_score,designDna:parseDesignDna(r.design_dna)}));
