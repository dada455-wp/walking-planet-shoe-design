import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {parseDesignDna} from '../lib/library-dna.ts';
import {hasCertifiedColorSeed,buildBatchColorPlan} from '../lib/color-dna.ts';
import {compileDesignAssetSemantics} from '../lib/design-asset-semantics.ts';
const archive=JSON.parse(readFileSync(new URL('../lib/inspiration-v10.json',import.meta.url)));
const seeds=JSON.parse(readFileSync(new URL('../lib/inspiration-v10-seeds.json',import.meta.url)));
const palettes=seeds.filter(s=>s.designDna),motifs=seeds.filter(s=>!s.designDna);
test('V10 archive preserves all workbook groups and actual preview assets',()=>{
 assert.deepEqual(archive.sheets.map(s=>s.records.length),[56,18,117,64,11]);
 for(const s of archive.sheets)for(const r of s.records)for(const im of r.images)assert.ok(existsSync(new URL('../public'+im.src,import.meta.url)));
 const season=archive.sheets.at(-1).records;assert.match(JSON.stringify(season.find(r=>r.id==='SS10')),/首次|编辑/);assert.match(JSON.stringify(season.find(r=>r.id==='SS11')),/视频/);
});
test('only deduplicated palette proposals with valid exact metadata enter color DNA',()=>{
 assert.equal(palettes.length,101);assert.equal(new Set(palettes.map(s=>s.id)).size,101);
 for(const s of palettes){assert.ok(parseDesignDna(s.designDna),s.id);assert.ok(hasCertifiedColorSeed(s),s.id);assert.equal(s.trendScore,0);assert.equal(s.imageKey,undefined);assert.ok(!/禁止.*AI|不.*AI|禁止二改|不可二改|不可商用|禁止商用/i.test(s.designDna.commercialEvidence));}
});
test('production color planner consumes new candidates without changing planner rules',()=>{
 let n=0;const result=buildBatchColorPlan(20,'other',len=>(n++*7)%len,palettes.map(s=>({...s,updatedAt:'2026-11-13'})));
 assert.equal(result.length,20);assert.ok(result.some(c=>c.sourceId?.startsWith('v4150-palette-')));
});
test('six original symbols compile to bounded optional semantics, not source imagery or material permission',()=>{
 const {cues,gaps}=compileDesignAssetSemantics(motifs);assert.equal(cues.length,6);assert.equal(gaps.length,0);
 for(const c of cues){assert.equal(c.support.optionalSymbol,true);assert.equal(c.support.structure,false);assert.equal(c.support.material,false);assert.equal(c.support.formalProgram,false);}
});
