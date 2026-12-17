import test from 'node:test';
import assert from 'node:assert/strict';
import {plan, programData} from './helpers/design-workflow-fixture.mjs';
import {bindReferenceProgramVariants} from '../lib/design-reference-program.ts';
import {lineDominantReferenceProgram} from '../lib/design-visual-strategy.ts';

test('same-family references send the selected source image instead of the first sibling',()=>{
  const variants=programData.sourceMapping.filter(v=>['N070','N099'].includes(v.sourceId));
  const references=variants.map(v=>({id:v.libraryFileId,imageKey:`fixture-${v.sourceId}`,name:v.sourceId}));
  const candidates=plan({seed:41,count:20,referencePrograms:programData.programs.filter(p=>p.id==='cage-bright'),sourceVariants:variants,references,materials:['synthetic','foam']});
  assert.equal(new Set(candidates.map(c=>c.hypothesis.referenceVariant.sourceId)).size,2);
  for(const c of candidates){
    assert.equal(c.reference.id,c.hypothesis.referenceVariant.libraryFileId);
    assert.match(c.hypothesis.layers.find(l=>l.role==='primary').instruction,/完整覆片/);
  }
});

test('reviewed full-panel and upper-lower relationships are not discarded as thin outlines',()=>{
  const variants=programData.sourceMapping.filter(v=>['N042','N070','N099','N084'].includes(v.sourceId));
  const bound=bindReferenceProgramVariants(programData.programs,variants);
  for(const id of ['N042','N070','N099','N084']){
    const program=bound.find(p=>p.variantSourceIds?.includes(id));
    assert.ok(program,id);
    assert.equal(lineDominantReferenceProgram(program),false,id);
  }
});

test('star dust selects a material-gated sidewall primary, not a painted mesh window',()=>{
  const candidates=plan({seed:7,count:12,referencePrograms:programData.programs.filter(p=>p.id==='cage-dark'),sourceVariants:programData.sourceMapping.filter(v=>v.sourceId==='N158'),materials:['mesh','synthetic','foam']});
  for(const c of candidates){
    const primary=c.hypothesis.layers.find(l=>l.role==='primary');
    assert.deepEqual(primary.resourceIds,['region:sidewall']);
    assert.match(primary.instruction,/星尘肌理场/);
  }
});

test('each of the ten reviewed designs reaches its own compiled visual relationship',()=>{
  for(const id of ['N042','N047','N070','N084','N099','N124','N156','N158','N169','N016']){
    const v=programData.sourceMapping.find(v=>v.sourceId===id);
    const candidates=plan({seed:17,count:12,referencePrograms:programData.programs.filter(p=>v.programIds.includes(p.id)),sourceVariants:[v],materials:['mesh','synthetic','foam'],closureSystem:'quicklace'});
    assert.ok(candidates.some(c=>c.hypothesis.referenceVariant?.sourceId===id),id);
    for(const c of candidates.filter(c=>c.hypothesis.referenceVariant?.sourceId===id)){
      assert.ok(c.hypothesis.layers.some(l=>l.medium==='surface' && l.role==='primary'),id);
    }
  }
});
