import {readFileSync,existsSync} from 'node:fs';
import {resolve,dirname,relative} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import ts from 'typescript';
import {SNEAKER_RULES,SNEAKER_RULEBOOK_VERSION,sneakerRulebookMarkdown} from '../lib/sneaker-rulebook.ts';
export const RULE_LOCK_PATH='rules/sneaker-rulebook.lock.json';
const norm=s=>s.replace(/\r\n/g,'\n');
const hash=s=>createHash('sha256').update(norm(s)).digest('hex');
const normalizePath=p=>p.replaceAll('\\','/');
const astSelection=(text,names,file)=>{
  const ast=ts.createSourceFile(file,text,ts.ScriptTarget.Latest,true,file.endsWith('.tsx')?ts.ScriptKind.TSX:ts.ScriptKind.TS),parts=[];
  const wanted=new Set(names);
  const walk=node=>{
    if(ts.isFunctionDeclaration(node)&&node.name&&wanted.has(node.name.text)){parts.push(node.getText(ast));wanted.delete(node.name.text);}
    if(ts.isVariableDeclaration(node)&&ts.isIdentifier(node.name)&&wanted.has(node.name.text)){parts.push(node.getText(ast));wanted.delete(node.name.text);}
    ts.forEachChild(node,walk);
  };walk(ast);if(wanted.size)throw Error('规则执行入口缺失：'+[...wanted].join(','));
  const selectedText=parts.join('\n');
  for(const node of ast.statements){
    if(!ts.isImportDeclaration(node)||!node.importClause)continue;
    const clause=node.importClause,names=[];if(clause.name)names.push(clause.name.text);
    if(clause.namedBindings&&ts.isNamedImports(clause.namedBindings))names.push(...clause.namedBindings.elements.map(e=>e.name.text));
    if(names.some(name=>new RegExp('\\b'+name+'\\b').test(selectedText)))parts.unshift(node.getText(ast));
  }
  return parts.join('\n');
};
/** Discover dependencies too: a helper moved to a new file cannot evade the lock. */
export function collectRuleSnapshot(root){
  const files=new Set(),queue=[...SNEAKER_RULES.map(r=>r.owner).filter(p=>p.startsWith('lib/')),
    'lib/reviewed-shoe-regions.ts','lib/part-candidate-curation.ts','lib/part-region-conflicts.ts','lib/visual-reference-policy.ts','lib/image-request-queue.ts','lib/original-lace-method.ts','lib/mixed-region-operations.ts','lib/drawn-selection.ts','lib/manual-shoe-parts.ts','lib/shoe-part-client.ts','lib/shoe-part-model.ts','lib/part-edit-mask.ts','workers/shoe-parts.worker.ts','lib/sneaker-rulebook.ts','lib/sneaker-lacing-rules.ts','lib/design-hypothesis.ts','lib/design-rule-policy.ts',
    'lib/material-model-types.ts','lib/material-model-core.ts','lib/material-model-client.ts','workers/shoe-material.worker.ts','lib/design-intent-contract.ts','lib/automatic-design-mix.ts','lib/material-design-contract.ts','lib/protected-part-map.ts','lib/protected-restore.ts','lib/visible-material-regions.ts','lib/design-outcome-batch.ts'];
  while(queue.length){
    const file=queue.shift();if(files.has(file))continue;
    const absolute=resolve(root,file);if(!existsSync(absolute))throw Error('规则源文件缺失：'+file);
    if(!normalizePath(absolute).startsWith(normalizePath(resolve(root))+'/'))throw Error('规则依赖超出项目');
    files.add(file);if(!file.endsWith('.ts'))continue;
    const ast=ts.createSourceFile(file,readFileSync(absolute,'utf8'),ts.ScriptTarget.Latest,true);
    for(const node of ast.statements){
      const spec=(ts.isImportDeclaration(node)||ts.isExportDeclaration(node))&&node.moduleSpecifier;
      if(!spec||!ts.isStringLiteral(spec))continue;
      const name=spec.text;if(!name.startsWith('.')&&!name.startsWith('@/lib/'))continue;
      let dep=name.startsWith('@/')?resolve(root,name.slice(2)):resolve(dirname(absolute),name);
      if(!/\.(ts|json)$/.test(dep))dep+='.ts';
      queue.push(normalizePath(relative(root,dep)));
    }
  }
  const entries={};for(const file of [...files].sort())entries[file]=hash(readFileSync(resolve(root,file),'utf8'));
  for(const file of ['scripts/check-sneaker-rule-lock.mjs','scripts/audit-design-prompts.mjs','components/sneaker-rulebook-panel.tsx','components/manual-shoe-part-picker.tsx','rules/archive/sneaker-rulebook-R4.lock.json','docs/archive/SNEAKER_RULEBOOK_R4.md','app/api/library/analyze/route.ts','app/api/shoe-analysis/route.ts','AGENTS.md','rules/archive/sneaker-rulebook-R1.lock.json','docs/archive/SNEAKER_RULEBOOK_R1.md','rules/archive/sneaker-rulebook-R2.lock.json','docs/archive/SNEAKER_RULEBOOK_R2.md','rules/archive/sneaker-rulebook-R3.lock.json','docs/archive/SNEAKER_RULEBOOK_R3.md','lib/original-detail-review.ts'])entries[file]=hash(readFileSync(resolve(root,file),'utf8'));
  for(const file of ['components/smart-shoe-part-picker.tsx','scripts/build-part-worker.mjs','pnpm-lock.yaml','public/vendor/shoe-parts.worker.js','public/vendor/onnx/ort-wasm-simd-threaded.mjs','public/vendor/onnx/LICENSE','public/models/slimsam/NOTICE','public/models/slimsam/LICENSE','public/models/slimsam/config.json','public/models/slimsam/preprocessor_config.json','rules/archive/sneaker-rulebook-R5.lock.json','docs/archive/SNEAKER_RULEBOOK_R5.md','rules/archive/sneaker-rulebook-R6.lock.json','docs/archive/SNEAKER_RULEBOOK_R6.md','rules/archive/sneaker-rulebook-R7.lock.json','docs/archive/SNEAKER_RULEBOOK_R7.md','rules/archive/sneaker-rulebook-R8.lock.json','docs/archive/SNEAKER_RULEBOOK_R8.md','rules/archive/sneaker-rulebook-R9.lock.json','docs/archive/SNEAKER_RULEBOOK_R9.md','rules/archive/sneaker-rulebook-R10.lock.json','docs/archive/SNEAKER_RULEBOOK_R10.md','rules/archive/sneaker-rulebook-R11.lock.json','docs/archive/SNEAKER_RULEBOOK_R11.md','components/position-material-picker.tsx','components/visual-reference-picker.tsx','rules/archive/sneaker-rulebook-R12.lock.json','docs/archive/SNEAKER_RULEBOOK_R12.md','rules/archive/sneaker-rulebook-R13.lock.json','docs/archive/SNEAKER_RULEBOOK_R13.md','rules/archive/sneaker-rulebook-R14.lock.json','docs/archive/SNEAKER_RULEBOOK_R14.md'])entries[file]=hash(readFileSync(resolve(root,file),'utf8'));
  for(const file of ['public/lace-references/original-d-n073.png','public/lace-references/original-d-n005.png','public/models/material-dino-v5/onnx/model_quantized.onnx','public/models/slimsam/onnx/vision_encoder_quantized.onnx','public/models/slimsam/onnx/prompt_encoder_mask_decoder_quantized.onnx','public/vendor/onnx/ort-wasm-simd-threaded.wasm'])entries[file]=createHash('sha256').update(readFileSync(resolve(root,file))).digest('hex');
  for(const board of JSON.parse(readFileSync(resolve(root,'lib/reference-f-v4166.json'),'utf8')).boards){
    if(!/^\/reference-boards-f\/N\d{3}\.jpg$/.test(board.url))throw Error('F组参考路径无效');
    const file='public'+board.url;
    const actual=createHash('sha256').update(readFileSync(resolve(root,file))).digest('hex');
    if(actual!==board.boardSha256)throw Error('F组参考图摘要不符：'+board.url);
    entries[file]=actual;
  }
  for(const file of ['rules/archive/sneaker-rulebook-R15.lock.json','docs/archive/SNEAKER_RULEBOOK_R15.md','rules/archive/sneaker-rulebook-R16.lock.json','docs/archive/SNEAKER_RULEBOOK_R16.md','rules/archive/sneaker-rulebook-R17.lock.json','docs/archive/SNEAKER_RULEBOOK_R17.md','rules/archive/sneaker-rulebook-R18.lock.json','docs/archive/SNEAKER_RULEBOOK_R18.md','rules/archive/sneaker-rulebook-R19.lock.json','docs/archive/SNEAKER_RULEBOOK_R19.md','rules/archive/sneaker-rulebook-R20.lock.json','docs/archive/SNEAKER_RULEBOOK_R20.md','rules/archive/sneaker-rulebook-R21.lock.json','docs/archive/SNEAKER_RULEBOOK_R21.md','components/visual-reference-picker.tsx','scripts/sample-reference-board-colors.py','rules/archive/sneaker-rulebook-R23.lock.json','docs/archive/SNEAKER_RULEBOOK_R23.md','lib/material-texture-classifier.ts','lib/material-learning-client.ts','lib/material-learning-store.ts','lib/material-learning-abc-v4155.json','components/material-learning-panel.tsx','lib/semantic-shoe-components.ts','lib/confirmed-shoe-regions-store.ts','lib/workspace-transfer.ts','docs/general-components-v4156.md','public/vendor/shoe-material.worker.js','public/models/material-dino-v5/manifest.json','public/models/material-dino-v5/head.json','public/models/material-dino-v5/config.json','public/models/material-dino-v5/preprocessor_config.json','public/models/material-dino-v5/LICENSE','rules/sneaker-rulebook-R26-approval.json','docs/material-model-v4157.md','rules/archive/sneaker-rulebook-R25.lock.json','docs/archive/SNEAKER_RULEBOOK_R25.md','rules/archive/sneaker-rulebook-R24.lock.json','docs/archive/SNEAKER_RULEBOOK_R24.md','rules/archive/sneaker-rulebook-R27.lock.json','docs/archive/SNEAKER_RULEBOOK_R27.md','rules/archive/sneaker-rulebook-R28.lock.json','docs/archive/SNEAKER_RULEBOOK_R28.md','rules/archive/sneaker-rulebook-R29.lock.json','docs/archive/SNEAKER_RULEBOOK_R29.md','rules/archive/sneaker-rulebook-R30.lock.json','docs/archive/SNEAKER_RULEBOOK_R30.md','rules/archive/sneaker-rulebook-R31.lock.json','docs/archive/SNEAKER_RULEBOOK_R31.md']){
    entries[file]=hash(readFileSync(resolve(root,file),'utf8'));
  }
  entries['public/models/material-dino-v5/.gitattributes']=hash(readFileSync(resolve(root,'public/models/material-dino-v5/.gitattributes'),'utf8'));
  const page=readFileSync(resolve(root,'app/page.tsx'),'utf8');
  entries['app/page.tsx#protected-review-gates']=hash(astSelection(page,['invalidateOriginalDetailReviews','draftDetailReviewBinding','hasRecordedDetailReview','upstreamOriginalDetailGate','masterProtectionGate','openOriginalDetailReview','saveOriginalDetailReview'],'page.tsx'));
  entries['components/original-detail-review.tsx']=hash(readFileSync(resolve(root,'components/original-detail-review.tsx'),'utf8'));
  entries['app/page.tsx#planning']=hash(astSelection(page,['currentLiveRules','compactLiveRuleText','runtimeDesignDna','draftSeed','draftStyleDirective','generateBatch','applyManualPartMap','recoverySnapshot','retryDraftMasterUnlocked','supplementDraftOriginals','setUploadAt','setWorkflowState','endDesign','masterReferenceFile','reviseUnlocked'],'page.tsx'));
  entries['app/page.tsx#pixel-mask-transport']=hash(astSelection(page,['callDesignApi','callDesignApiWithGeometry','manualPartMode'],'page.tsx'));
  const route=readFileSync(resolve(root,'app/api/design/route.ts'),'utf8');
  entries['app/api/design/route.ts#assembly']=hash(astSelection(route,['hardRules','masterExecution','compactMasterExecution','masterBuildLocks','legacyMasterMaterialBoundary','masterSurfaceMap','lockedSourceBuild','buildPrompt','POST'],'route.ts'));
  const library=readFileSync(resolve(root,'app/api/library/route.ts'),'utf8');
  entries['app/api/library/route.ts#rule-mutations']=hash(astSelection(library,['POST','PATCH','DELETE'],'route.ts'));
  const pkg=JSON.parse(readFileSync(resolve(root,'package.json'),'utf8'));
  entries['package.json#rule-check-hooks']=hash(JSON.stringify({build:pkg.scripts.build,test:pkg.scripts.test,checkRules:pkg.scripts['check:rules']}));
  entries['package.json#segmentation-runtime']=hash(JSON.stringify({dev:pkg.scripts.dev,transformers:pkg.dependencies['@huggingface/transformers']}));
  return entries;
}
export function ruleLockDifferences(lock,current){
  const issues=[];
  if(lock.version!==1||lock.rulebook!==SNEAKER_RULEBOOK_VERSION||!lock.approval?.userInstruction||!lock.approval?.confirmedAt)issues.push('锁定版本或用户确认记录缺失');
  for(const key of new Set([...Object.keys(lock.entries||{}),...Object.keys(current)]))if(lock.entries?.[key]!==current[key])issues.push(key);
  return issues;
}
export function checkRuleLock(root){
  const lock=JSON.parse(readFileSync(resolve(root,RULE_LOCK_PATH),'utf8'));
  const changes=ruleLockDifferences(lock,collectRuleSnapshot(root));
  if(norm(readFileSync(resolve(root,'docs/SNEAKER_RULEBOOK.md'),'utf8'))!==norm(sneakerRulebookMarkdown()))changes.push('docs/SNEAKER_RULEBOOK.md（与唯一规则源不同步）');
  return {version:lock.rulebook,locked:changes.length===0,changes,sourceCount:Object.keys(lock.entries||{}).length};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  try{
    const result=checkRuleLock(process.cwd());
    console.log(JSON.stringify(result,null,2));
    if(!result.locked){console.error('规则已锁定，停止发布。先向用户列出具体差异及影响，取得明确确认后更新唯一规则源、确认记录并重新锁定。此工具不提供自动接受或更新锁的选项。');process.exitCode=1;}
  }catch(error){console.error(error.message);process.exitCode=1;}
}
