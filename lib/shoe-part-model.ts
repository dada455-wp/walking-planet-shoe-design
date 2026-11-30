import {
  SamModel,
  AutoProcessor,
  RawImage,
  env,
  Tensor,
} from '@huggingface/transformers';
import {
  encodePartMask,
  maskArea,
  maskBounds,
  splitPartMask,
  partMaskIoU,
  cleanPartProposal,
  constrainPartProposalToBox,
  maskAt,
  type PartMask,
} from './part-mask.ts';
import {buildMacroShoeGuide} from './shoe-macro-guide.ts';
import {partMaskIntersectionArea} from './part-region-conflicts.ts';
import {separateVisiblePartLayers,trimTouchingPanelEdges} from './visible-part-layers.ts';
import {organizePartCandidates} from './part-candidate-curation.ts';
import {chooseIndependentPartOutlines,cropLocalPartMask,partRefinementCrop,partRefinementSeeds,partNeedsProtectionReview,placeLocalPartMask,shoeUpperDepth} from './automatic-part-refinement.ts';
import {foregroundSilhouette} from './design-geometry.ts';
export const SHOE_PART_MODEL = 'slimsam-77-uniform-q8-v1';
export type PartCandidate = { mask: PartMask; score: number; hint?:string; surfaceHint?:'toe'|'forefoot'|'midfoot'|'quarter'|'heel'|'sidewall'; boundaryWarning?:string; alternative?:true };
type Notice = (message: string) => void;
/** This model proposes boundaries, NOT shoe materials, protected-part labels or permission. */
export class ShoePartModel {
  private model: any;
  private processor: any;
  private image: any;
  private input: any;
  private embeddings: any;
  private base: string;
  private wasm: string;
  constructor(base = '/models/', wasm = '/vendor/onnx/') {
    this.base = base;
    this.wasm = wasm;
  }
  async load(notice: Notice = () => {}) {
    if (this.model) return;
    env.allowLocalModels = true;
    env.allowRemoteModels = false;
    env.localModelPath = this.base;
    env.backends.onnx.wasm!.wasmPaths = this.wasm;
    env.backends.onnx.wasm!.numThreads = 1;
    this.model = await SamModel.from_pretrained('slimsam', {
      dtype: 'q8',
      progress_callback: (p: any) => {
        if (p.status === 'progress')
          notice('正在加载本机分区模型 ' + Math.round(p.progress || 0) + '%');
      },
    });
    this.processor = await AutoProcessor.from_pretrained('slimsam');
  }
  async setImage(image: RawImage, notice: Notice = () => {}) {
    await this.load(notice);
    for (const t of Object.values(this.embeddings || {}) as Tensor[])
      t.dispose();
    this.image = image;
    notice('正在读取原鞋结构…');
    this.input = await this.processor(image);
    this.embeddings = await this.model.get_image_embeddings(this.input);
    this.input.pixel_values.dispose();
  }
  get size() {
    return { width: this.image.width, height: this.image.height };
  }
  private async infer(
    queries: { coords: number[][]; labels: number[] }[],
  ): Promise<PartCandidate[][]> {
    const { width, height } = this.size,
      [rh, rw] = this.input.reshaped_input_sizes[0],
      n = queries[0].coords.length;
    const pts = new Tensor(
      'float32',
      Float32Array.from(
        queries.flatMap((q) => q.coords.flatMap((p) => [p[0] * rw, p[1] * rh])),
      ),
      [1, queries.length, n, 2],
    );
    const labels = new Tensor(
      'int64',
      BigInt64Array.from(queries.flatMap((q) => q.labels).map(BigInt)),
      [1, queries.length, n],
    );
    const output = await this.model({
      ...this.embeddings,
      input_points: pts,
      input_labels: labels,
    });
    const masks = await this.processor.post_process_masks(
      output.pred_masks,
      this.input.original_sizes,
      this.input.reshaped_input_sizes,
    );
    const scores = output.iou_scores.data as Float32Array;
    const result = queries.map((_, q) =>
      Array.from({ length: 3 }, (_, i) => ({
        mask: encodePartMask(
          masks[0].data.subarray(
            (q * 3 + i) * width * height,
            (q * 3 + i + 1) * width * height,
          ),
          width,
          height,
        ),
        score: scores[q * 3 + i],
      })),
    );
    pts.dispose();
    labels.dispose();
    output.pred_masks.dispose();
    output.iou_scores.dispose();
    masks.forEach((m: Tensor) => m.dispose());
    return result;
  }
  async predict(
    points: { x: number; y: number; add: boolean }[],
    box?: { x0: number; y0: number; x1: number; y1: number },
    options:{addBoxCenter?:boolean;preserveComponent?:boolean}={},
  ): Promise<PartCandidate[]> {
    const scaled = points.map((p) => [p.x, p.y]);
    const labels: number[] = points.map((p) => (p.add ? 1 : 0));
    // This pinned SlimSAM export supports point prompts, not native input_boxes.
    // Positive center + negative exterior clicks constrain the requested neighborhood.
    if (box) {
      const cx = (box.x0 + box.x1) / 2,
        cy = (box.y0 + box.y1) / 2,
        dx = Math.max(0.006, (box.x1 - box.x0) * 0.05),
        dy = Math.max(0.006, (box.y1 - box.y0) * 0.05);
      if(options.addBoxCenter!==false){scaled.push([cx, cy]);labels.push(1);}
      for (const p of [
        [box.x0 - dx, cy],
        [box.x1 + dx, cy],
        [cx, box.y0 - dy],
        [cx, box.y1 + dy],
        [box.x0 - dx, box.y0 - dy],
        [box.x1 + dx, box.y1 + dy],
      ]) {
        scaled.push(p.map((v) => Math.max(0, Math.min(0.999999, v))));
        labels.push(0);
      }
    }
    if (!scaled.length) throw Error('请先点选或框选一个部件');
    const predictions = (await this.infer([{ coords: scaled, labels }]))[0];
    if (!box || options.preserveComponent) return predictions;
    return predictions.flatMap((p) => {
      const mask = constrainPartProposalToBox(p.mask, box);
      return mask ? [{ ...p, mask }] : [];
    });
  }
  async automatic(
    notice: Notice = () => {},
    cancelled = () => false,
  ): Promise<PartCandidate[]> {
    const {width,height}=this.size;
    const guide=buildMacroShoeGuide(this.image.rgba().data,width,height);
    if(!guide?.queries.length)throw Error('无法确定单只鞋的结构搜索范围；请使用框选补充，原有范围保持。');
    let searches=0;
    const search=(...args:Parameters<ShoePartModel['predict']>)=>{
      searches++;
      return this.predict(...args);
    };
    const result:PartCandidate[]=[];
    const supportedQueries=new Set<string>();
    const completed:{candidate:PartCandidate;points:{x:number;y:number;add:boolean}[]}[]=[];
    const supportedAnswers=(items:PartCandidate[],points:{x:number;y:number;add:boolean}[],minScore:number)=>{
      const supported:PartCandidate[]=[];
      for(const item of items){
        if(item.score<minScore)continue;
        const cleaned=cleanPartProposal(item.mask,Math.max(12,Math.round(width*height*.00004)));
        const pieces=splitPartMask(cleaned,Math.max(8,Math.round(width*height*.001)),12);
        const mask=pieces.find(piece=>points.every(point=>maskAt(piece,point.x,point.y)===point.add));
        if(mask&&maskArea(mask)>=width*height*.006)supported.push({...item,mask});
      }
      return supported;
    };
    const choose=(items:PartCandidate[],points:{x:number;y:number;add:boolean}[],minScore:number)=>{
      const supported=supportedAnswers(items,points,minScore);
      if(!supported.length)return;
      // SAM returns object and component scales. Prefer the complete connected component
      // among comparably supported answers, rather than always choosing its larger parent.
      const bestScore=Math.max(...supported.map(item=>item.score));
      return supported.filter(item=>item.score>=bestScore-.1).sort((a,b)=>maskArea(a.mask)-maskArea(b.mask)||b.score-a.score)[0];
    };
    const reviewWarning=(chosen:PartCandidate,query:typeof guide.queries[number])=>{
      const touchesContact=guide.groundSamples.some(point=>maskAt(chosen.mask,point.x,point.y))
        ||guide.groundWarningSamples.filter(point=>maskAt(chosen.mask,point.x,point.y)).length>=2;
      const overlapsOtherPlane=query.surfaceHint==='sidewall'&&completed.some(entry=>entry.candidate.surfaceHint!=='sidewall'&&partMaskIntersectionArea(chosen.mask,entry.candidate.mask)/maskArea(entry.candidate.mask)>.12);
      const bounds=maskBounds(chosen.mask),observedWidth=guide.bounds.x1-guide.bounds.x0,observedHeight=guide.bounds.y1-guide.bounds.y0;
      const wholeEnvelope=maskArea(chosen.mask)>width*height*guide.foregroundFraction*.65&&bounds.width>observedWidth*.8&&bounds.height>observedHeight*.8;
      return touchesContact||overlapsOtherPlane?'此候选可能合并围条、厚底或接地底齿。请先拆分或修边，再确认实际部件；整块不能直接参与设计。':wholeEnvelope?'这个大范围横跨原鞋多个可见边界，请先核清部件并拆分。':undefined;
    };
    const add=(chosen:PartCandidate,query:typeof guide.queries[number],points:typeof query.points)=>{
      const duplicate=result.find(item=>partMaskIoU(item.mask,chosen.mask)>=.8);
      if(duplicate)return duplicate;
      const boundaryWarning=reviewWarning(chosen,query);
      const candidate={...chosen,hint:query.hint,surfaceHint:query.surfaceHint,...(boundaryWarning?{boundaryWarning}:{})};
      result.push(candidate);
      completed.push({candidate,points:points.filter(point=>point.add&&maskAt(chosen.mask,point.x,point.y))});
      return candidate;
    };
    for(const [index,query]of guide.queries.entries()){
      if(cancelled())throw Error('已取消结构提取；原有选择仍保留');
      notice(`正在提取完整结构 ${index+1}/${guide.queries.length}…`);
      const negatives=query.id==='broad-sidewall'?completed.filter(entry=>!entry.candidate.boundaryWarning&&entry.candidate.surfaceHint!=='sidewall').flatMap(entry=>entry.points.map(point=>({...point,add:false}))):[];
      // A loose window can span several real panels. One observed point
      // requests one component instead of requiring every point to join it.
      const center=query.points[Math.floor(query.points.length/2)];
      const prompts=[center,...negatives];
      const minScore=query.id==='broad-sidewall'?.85:.7;
      let chosen=choose(await search(prompts,query.box,{addBoxCenter:false,preserveComponent:true}),prompts,minScore);
      if(cancelled())throw Error('已取消结构提取；原有选择仍保留');
      if(!chosen)continue;
      // Expand the search using the actual connected answer. Its edges may extend
      // past the initial loose window, especially on continuous uppers and thick soles.
      const bounds=maskBounds(chosen.mask);
      const box={x0:Math.max(0,Math.min(query.box.x0,bounds.x)-.01),y0:Math.max(0,Math.min(query.box.y0,bounds.y)-.01),x1:Math.min(.999999,Math.max(query.box.x1,bounds.x+bounds.width)+.01),y1:Math.min(.999999,Math.max(query.box.y1,bounds.y+bounds.height)+.01)};
      if(bounds.x<query.box.x0||bounds.y<query.box.y0||bounds.x+bounds.width>query.box.x1||bounds.y+bounds.height>query.box.y1){
        const refined=choose(await search(prompts,box,{addBoxCenter:false,preserveComponent:true}),prompts,minScore);
        if(cancelled())throw Error('已取消结构提取；原有选择仍保留');
        if(refined&&maskArea(refined.mask)>=maskArea(chosen.mask)*.8&&partMaskIoU(refined.mask,chosen.mask)>=.55)chosen=refined;
      }
      const added=add(chosen,query,prompts);
      if(!added.boundaryWarning)supportedQueries.add(query.id);
    }
    // A missing upper is retried around an actual uncovered seed. This is bounded
    // and reuses the same image embeddings, without the old dense-grid scan.
    const missing=guide.queries.filter(query=>query.surfaceHint!=='sidewall'&&!supportedQueries.has(query.id)).sort((a,b)=>Number(b.id==='main-upper')-Number(a.id==='main-upper')).slice(0,3);
    for(const query of missing){
      if(cancelled())throw Error('已取消结构提取；原有选择仍保留');
      notice('正在补查遗漏的连续鞋面…');
      const center=query.points[Math.floor(query.points.length/2)];
      const alternate=query.points.filter(point=>point!==center);
      const point=alternate.find(point=>!result.some(part=>!part.boundaryWarning&&maskAt(part.mask,point.x,point.y)))||alternate[0]||center;
      const prompts=[point,...guide.groundSamples];
      const chosen=choose(await search(prompts,guide.bounds,{addBoxCenter:false,preserveComponent:true}),prompts,.7);
      if(cancelled())throw Error('已取消结构提取；原有选择仍保留');
      if(chosen)add(chosen,query,prompts);
    }
    if(!result.length)throw Error('未找到有足够支持的完整结构范围；请框选需要的裁片，尚未授权任何区域。');
    const searchLimit=guide.queries.length*2+3;
    // A broad one-point answer can cover several real panels. Where a main
    // panel was hidden by curation, compare every supported scale against the
    // independently found neighbours before accepting a new outline.
    const primary=organizePartCandidates(result.filter(item=>!item.boundaryWarning)).primary;
    for(const query of guide.queries){
      if(searches>=searchLimit||primary.length<2)break;
      if(query.id!=='front-upper'&&query.id!=='main-upper')continue;
      if(primary.some(item=>item.hint===query.hint))continue;
      const points=query.id==='front-upper'?[query.points[0],query.points.at(-1)!]:query.points;
      const previous=result.filter(item=>item.hint===query.hint);
      if(!previous.some(item=>points.every(point=>maskAt(item.mask,point.x,point.y))))continue;
      // A rear panel touching one middle seed is not evidence that all upper
      // seeds are covered. A replacement must still support every original
      // seed, so a newly found tiny window cannot discard the complete panel.
      if(points.every(point=>primary.some(item=>maskAt(item.mask,point.x,point.y))))continue;
      if(cancelled())throw Error('已取消结构提取；原有选择仍保留');
      notice('正在补查前掌和中部的独立鞋面…');
      let answers:PartCandidate[];
      try {
        answers=await search(points,query.box,{addBoxCenter:false,preserveComponent:true});
      } catch {
        answers=[];
      }
      if(cancelled())throw Error('已取消结构提取；原有选择仍保留');
      const recovered=supportedAnswers(answers,points,.7).sort((a,b)=>b.score-a.score).flatMap(answer=>{
        if(reviewWarning(answer,query))return [];
        const mask=trimTouchingPanelEdges(answer.mask,primary.map(item=>item.mask));
        if(!mask||!points.every(point=>maskAt(mask,point.x,point.y)))return [];
        return [{...answer,mask,hint:query.hint,surfaceHint:query.surfaceHint}];
      })[0];
      if(!recovered)continue;
      for(const item of previous){
        item.alternative=true;
        item.boundaryWarning ||= '这个备选需要和已补回的独立鞋面核对边界，请先拆分或修边。';
      }
      result.push(recovered);
      primary.push(recovered);
    }
    // Use only spare searches from the existing extraction budget. Keep the full
    // unconfirmed alternatives whenever the second image query cannot separate them.
    const overlapChecks=Math.max(0,Math.min(2,searchLimit-searches));
    const broad=await separateVisiblePartLayers(result,async ({parent,points})=>{
      if(cancelled())throw Error('已取消结构提取；原有选择仍保留');
      notice('正在核对重叠候选的可见分界…');
      const bounds=maskBounds(parent.mask);
      const box={x0:Math.max(0,bounds.x-.01),y0:Math.max(0,bounds.y-.01),x1:Math.min(.999999,bounds.x+bounds.width+.01),y1:Math.min(.999999,bounds.y+bounds.height+.01)};
      let answers:PartCandidate[];
      try {
        answers=await search(points,box,{addBoxCenter:false,preserveComponent:true});
      } catch {
        answers=[];
      }
      if(cancelled())throw Error('已取消结构提取；原有选择仍保留');
      return answers;
    },overlapChecks);
    if(typeof this.image.clone!=='function')return broad;
    return this.refineBroadPanels(broad,notice,cancelled);
  }

  /** Reuse the same model and its whole-shoe embedding afterwards. A local crop
   * changes the model scale; all candidate masks map back to the original pixels. */
  private async refineBroadPanels(
    broad:PartCandidate[],notice:Notice,cancelled:()=>boolean,
  ):Promise<PartCandidate[]>{
    const {image,input,embeddings}=this;
    const {width,height}=this.size;
    const remaining=[...broad];
    const parents=broad.filter(p=>!p.alternative&&!p.boundaryWarning
      &&['forefoot','midfoot','quarter','heel'].includes(p.surfaceHint||'')
      &&maskArea(p.mask)>width*height*.085)
      .sort((a,b)=>maskArea(b.mask)-maskArea(a.mask)).slice(0,1);
    const missedCenter=broad.find(p=>p.alternative&&p.boundaryWarning&&p.surfaceHint==='midfoot'&&maskArea(p.mask)>width*height*.09);
    if(parents.length&&missedCenter)parents.push(missedCenter);
    if(!parents.length)return broad;
    const foreground=foregroundSilhouette(new Uint8ClampedArray(image.rgba().data),width,height);
    const depth=shoeUpperDepth(foreground,width,height);
    for(const parent of parents){
      if(cancelled())throw Error('已取消结构提取；原有选择仍保留');
      const crop=partRefinementCrop(parent.mask,parent===missedCenter);
      const clipped=cropLocalPartMask(parent.mask,crop);
      const closeup=await image.clone().crop([crop.left,crop.top,crop.right,crop.bottom]);
      const rgba=closeup.rgba().data as Uint8Array;
      const points=partRefinementSeeds(clipped,rgba,parent===missedCenter);
      if(points.length<6)continue;
      notice('正在放大复查独立覆件、织面及其接缝…');
      try{
        this.embeddings=undefined;
        await this.setImage(closeup,()=>{});
        const observations:{point:typeof points[number];outlines:PartCandidate[]}[]=[];
        for(let i=0;i<points.length;i+=4){
          if(cancelled())throw Error('已取消结构提取；原有选择仍保留');
          const batch=points.slice(i,i+4);
          const outlines=await this.infer(batch.map(p=>({coords:[[p.x,p.y]],labels:[1]})));
          observations.push(...batch.map((point,index)=>({point,outlines:outlines[index]})));
        }
        const siblings=remaining.filter(p=>p!==parent&&!p.alternative&&!p.boundaryWarning);
        const children=chooseIndependentPartOutlines(clipped,rgba,observations).flatMap(child=>{
          const full=placeLocalPartMask(child.mask,crop,width,height);
          const mask=trimTouchingPanelEdges(full,siblings.map(p=>p.mask));
          if(!mask||parent===missedCenter&&child.score<.88||partNeedsProtectionReview(mask,foreground,depth))return [];
          return [{...child,mask,surfaceHint:parent.surfaceHint,hint:'局部复查独立边界候选'}];
        });
        if(children.length>=(parent===missedCenter?1:2)){
          remaining.splice(remaining.indexOf(parent),1,...children,{
            ...parent,alternative:true,boundaryWarning:'这个大范围包含多个可见部件。独立候选已单列，剩余边界尚未拆清。',
          });
        }
      }catch(error){
        if(cancelled())throw error;
        notice('局部复查未找到可核对的独立边界，保留原有候选。');
      }finally{
        for(const tensor of Object.values(this.embeddings||{}) as Tensor[])tensor.dispose();
        this.image=image;this.input=input;this.embeddings=embeddings;
      }
    }
    return remaining;
  }
  async automaticDetails(
    notice: Notice = () => {},
    cancelled = () => false,
  ): Promise<PartCandidate[]> {
    const { width, height } = this.size,
      rgba = this.image.rgba().data as Uint8Array,
      found: PartCandidate[] = [];
    const points: { x: number; y: number }[] = [];
    for (let y = 0; y < 11; y++)
      for (let x = 0; x < 18; x++) {
        const px = (x + 0.5) / 18,
          py = (y + 0.5) / 11,
          i = (Math.floor(py * height) * width + Math.floor(px * width)) * 4;
        if (Math.min(rgba[i], rgba[i + 1], rgba[i + 2]) < 235)
          points.push({ x: px, y: py });
      }
    for (let index = 0; index < points.length; index += 4) {
      if (cancelled()) throw Error('已取消分区；原有选择仍保留');
      notice(`正在寻找部件 ${index + 1}/${points.length}，可随时取消…`);
      const items = (
        await this.infer(
          points
            .slice(index, index + 4)
            .map((p) => ({ coords: [[p.x, p.y]], labels: [1] })),
        )
      ).flat();
      for (const item of items) {
        const area = maskArea(item.mask) / (width * height);
        if (item.score < 0.76 || area < 0.004 || area > 0.55) continue;
        const bounds = maskBounds(item.mask);
        if (
          (bounds.width > 0.98 && bounds.height > 0.98) ||
          Number(bounds.x === 0) +
            Number(bounds.y === 0) +
            Number(bounds.x + bounds.width >= 0.999) +
            Number(bounds.y + bounds.height >= 0.999) >=
            3
        )
          continue;
        // Disconnected parts (e.g. three raised letters) stay individually clickable.
        const parts = splitPartMask(
          cleanPartProposal(
            item.mask,
            Math.max(12, Math.round(width * height * 0.00004)),
          ),
          Math.max(12, Math.round(width * height * 0.004)),
          12,
        );
        for (const mask of parts) {
          if (found.some((f) => partMaskIoU(f.mask, mask) > 0.8)) continue;
          found.push({ mask, score: item.score });
        }
      }
      if (found.length > 100) break;
    }
    return found.sort((a, b) => b.score - a.score).slice(0, 60);
  }
  async dispose() {
    for (const t of Object.values(this.embeddings || {}) as Tensor[])
      t.dispose();
    if (this.model) await this.model.dispose();
    this.model = undefined;
    this.image = undefined;
  }
}
