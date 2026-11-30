'use client';
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent,
  type ReactNode,
} from 'react';
import {refineDrawnSelection} from '../lib/drawn-selection';
import {nextRegionNumber,regionDisplayLabel} from '../lib/mixed-region-operations';
import {clipPendingShoeRegions,clipShoeDesignMask,embeddedShoeRegions,isLockedShoePart,splitOptionalMaterialRegions,splitVisibleMaterialInset} from '../lib/visible-material-regions';
import {organizePartCandidates} from '../lib/part-candidate-curation';
import {sameManualPartTask,listPartConfirmationConflicts,listPartRegionOverlaps,subtractPartConfirmationConflicts,mergeLinkedPartRegions,partMaskIntersectionArea} from '../lib/part-region-conflicts';
import {MaterialLearningPanel,MaterialCandidateDetail,learnConfirmedMaterial,materialCandidateNames,type RegionMaterialSuggestions} from './material-learning-panel';
import type {HistoricalMaterialInput} from '../lib/material-learning-store';
import {getReviewedShoeRegions} from '../lib/reviewed-shoe-regions';
import {CONFIRMED_SHOE_REGIONS_EVENT,readConfirmedShoeRegions,recordConfirmedShoeRegions,findConfirmedShoeRegions,reuseConfirmedShoeRegions,type ConfirmedShoeRegions} from '../lib/confirmed-shoe-regions-store';
import { ShoePartClient } from '../lib/shoe-part-client';
import {
  partMaterialAction,
  PART_SURFACES,
  partSurfaceName,
  PART_MATERIALS,
  PROTECTED_PART_KINDS,
  parseManualPartMap,
  partPixelMask,
  type ManualPartMap,
  type ManualShoePart,
  type PartPoint,
} from '../lib/manual-shoe-parts';
import {
  decodePartMask,
  encodePartMask,
  maskArea,
  maskBounds,
  combinePartMasks,
  paintPartMask,
  polygonPartMask,
  splitPartMask,
  partMaskIoU,
  type PartMask,
} from '../lib/part-mask';
type Props = {
  source?: { file: File; url: string };
  value: unknown;
  onChange: (value: ManualPartMap | undefined) => void;
  hashSource: (file: File) => Promise<string>;
  materials?: readonly string[];
  legacy?: ReactNode;
  accountId?:string;
  learningHistory?:HistoricalMaterialInput;
};
type Tool =
  | 'lasso'
  | 'pick'
  | 'box-add'
  | 'box-sub'
  | 'point-add'
  | 'point-sub'
  | 'brush-add'
  | 'brush-sub'
  | 'material-inset'
  | 'split';
const toolNames: Record<Exclude<Tool, 'material-inset'>, string> = {
  lasso: '圈选新区域',
  pick: '选择已有范围',
  'box-add': '框选补选',
  'box-sub': '框选减选',
  'point-add': '加点修边',
  'point-sub': '减点修边',
  'brush-add': '画笔补选',
  'brush-sub': '画笔减选',
  split: '画线拆分',
};
const materialName = (id: string) =>
  id === 'rubber' ? '橡胶' : PART_MATERIALS[id as keyof typeof PART_MATERIALS] || '材质待确认';
const regionPositionName = (surface: string) =>
  surface === 'sidewall' ? '鞋帮／非接地中底侧面' : partSurfaceName(surface);
const isAdvancedCandidate = (part: ManualShoePart) => part.id.startsWith('detail_') || part.id.startsWith('macro_alt_');
const isAutomaticPart = (part: ManualShoePart) => part.id.startsWith('macro_') || part.id.startsWith('detail_');
const sameBoundary = (left: PartMask | undefined, right: PartMask) => Boolean(left && (
  left === right || (left.width === right.width && left.height === right.height && left.runs.length === right.runs.length && left.runs.every((run,index) => run === right.runs[index]))
));

function regionMarkerPoint(bits: Uint8Array, width: number, height: number, bounds: ReturnType<typeof maskBounds>) {
  const centerX = (bounds.x + bounds.width / 2) * width;
  const centerY = (bounds.y + bounds.height / 2) * height;
  let closest = -1;
  let bestDistance = Infinity;
  for (let i = 0; i < bits.length; i++) {
    if (!bits[i]) continue;
    const x = i % width + .5;
    const y = Math.floor(i / width) + .5;
    const distance = (x - centerX) ** 2 + (y - centerY) ** 2;
    if (distance < bestDistance) {
      closest = i;
      bestDistance = distance;
    }
  }
  if (closest < 0) return;
  return { x: (closest % width + .5) / width, y: (Math.floor(closest / width) + .5) / height };
}

export function SmartShoePartPicker({
  source,
  value,
  onChange,
  hashSource,
  materials = [],
  legacy,
  accountId,
  learningHistory,
}: Props) {
  const [open, setOpen] = useState(true),
    [hash, setHash] = useState(''),
    [size, setSize] = useState({ width: 0, height: 0 }),
    [tool, setTool] = useState<Tool>('pick'),
    [active, setActive] = useState(''),
    [autoEdge,setAutoEdge]=useState(true),
    [hover, setHover] = useState(''),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState(''),
    [zoom, setZoom] = useState(1),
    [showCandidates, setShowCandidates] = useState(true),
    [stroke, setStroke] = useState<PartPoint[]>([]),
    [radius, setRadius] = useState(12),
    [history, setHistory] = useState<(ManualPartMap | undefined)[]>([]),
    [redo, setRedo] = useState<(ManualPartMap | undefined)[]>([]);
  const [advanced,setAdvanced]=useState(false),[materialSplit,setMaterialSplit]=useState(false),[reviewApplyPending,setReviewApplyPending]=useState(false);
  const [materialSuggestions,setMaterialSuggestions]=useState<RegionMaterialSuggestions>({});
  const [savedRegions,setSavedRegions]=useState<ConfirmedShoeRegions|undefined>(undefined),[savedPreview,setSavedPreview]=useState(false),[savedRegionsMessage,setSavedRegionsMessage]=useState('');
  const savedPreviewCanvas=useRef<HTMLCanvasElement>(null);
  const confirmedSaveRequest=useRef(0);
  const ownerRef=useRef({accountId,source:source?.file});ownerRef.current={accountId,source:source?.file};
  const [boundaryChecks,setBoundaryChecks] = useState(() => new Map<string,{sourceHash:string; mask:PartMask}>());
  const photoPixels=useRef<Uint8ClampedArray|undefined>(undefined);
  const canvas = useRef<HTMLCanvasElement>(null),
    client = useRef<ShoePartClient | undefined>(undefined),
    ready = useRef(false),
    pointsRef = useRef<PartPoint[]>([]),
    lastClick = useRef<PartPoint | undefined>(undefined),
    cycleRef = useRef(0),
    sourceEpoch = useRef(0);
  const parsed = useMemo(() => parseManualPartMap(value), [value]),
    reviewed=useMemo(()=>getReviewedShoeRegions(hash,size.width,size.height),[hash,size.width,size.height]),
    storedMap = parsed?.sourceHash === hash ? parsed : undefined,
    map = useMemo(() => storedMap && clipPendingShoeRegions(storedMap), [storedMap]),
    parts = map?.parts || [],
    current = parts.find((p) => p.id === active);
  const regionAppearance = useMemo(() => {
    const usedLabels = new Set<string>();
    const reservedLabels = new Set(parts.map(regionDisplayLabel));
    let nextNumber = nextRegionNumber(parts);
    return new Map(parts.map((part, index) => {
      let label = regionDisplayLabel(part, index);
      if (usedLabels.has(label)) {
        do { label = String(nextNumber++); } while (reservedLabels.has(label));
      }
      usedLabels.add(label);
      const color = 'hsl(' + ((215 + index * 137.508) % 360).toFixed(2) + ' 65% 37%)';
      return [part.id, { label, color }] as const;
    }));
  }, [map]);
  const displayLabel = (part: ManualShoePart) => regionAppearance.get(part.id)!.label;
  const regionButtonStyle = (part: ManualShoePart) => {
    const color = regionAppearance.get(part.id)!.color;
    return { borderColor: color, boxShadow: 'inset 4px 0 ' + color };
  };
  const currentLocked = current ? isLockedShoePart(current) : false;
  const needsBoundaryCheck = (part: ManualShoePart) => {
    if (!isAutomaticPart(part) || part.confirmed || isLockedShoePart(part)) return false;
    const checked = boundaryChecks.get(part.id);
    return !checked || checked.sourceHash !== hash || !sameBoundary(part.mask, checked.mask);
  };
  const currentNeedsBoundaryCheck = Boolean(current && needsBoundaryCheck(current));
  const showMaterialControls = Boolean(current && !currentLocked && !materialSplit && !current.boundaryWarning && !currentNeedsBoundaryCheck);
  const discardChangedBoundaryChecks = (next: ManualPartMap | undefined) => {
    setBoundaryChecks(previous => {
      if (!previous.size) return previous;
      const kept = new Map(previous);
      for (const [id,checked] of previous) {
        const part = next?.parts.find(item => item.id === id);
        if (!part || isLockedShoePart(part) || next?.sourceHash !== checked.sourceHash || !sameBoundary(part.mask, checked.mask)) kept.delete(id);
      }
      return kept.size === previous.size ? previous : kept;
    });
  };
  const insets = useMemo(() => map && current && materialSplit ? embeddedShoeRegions(map, current) : [], [map,current,materialSplit]);
  const lockedSelections = useMemo(() => map?.parts.filter(part => {
    if (!part.confirmed || !part.selected || part.kind !== 'surface') return false;
    const mask = partPixelMask(map, part);
    return clipShoeDesignMask(map, mask) !== mask;
  }) || [], [map]);
  const pending=parts.find(p=>!p.candidate&&p.kind==='surface'&&!p.confirmed);
  const candidateLayout=useMemo(()=>organizePartCandidates(
    parts.filter(p=>p.candidate&&!isAdvancedCandidate(p)).map(part=>({part,mask:part.mask||partPixelMask({...map!,...size},part),score:part.boundaryWarning?-1:1})),
    parts.filter(p=>!p.candidate).map(part=>part.mask||partPixelMask({...map!,...size},part)),
  ),[map,size.width,size.height]);
  const primaryCandidates=useMemo(()=>candidateLayout.primary.map(item=>item.part),[candidateLayout]);
  const alternativeCandidates=useMemo(()=>[...candidateLayout.alternatives.map(item=>item.part),...parts.filter(p=>p.candidate&&isAdvancedCandidate(p))],[candidateLayout,map]);
  const visibleCandidateIds=useMemo(()=>new Set((advanced?[...primaryCandidates,...alternativeCandidates]:primaryCandidates).map(part=>part.id)),[primaryCandidates,alternativeCandidates,advanced]);
  const showPart=(p:ManualShoePart)=>!p.candidate||(showCandidates&&visibleCandidateIds.has(p.id));
  const mapRef = useRef(map);
  mapRef.current = map;
  useEffect(() => {
    const epoch = ++sourceEpoch.current;
    setHash('');
    photoPixels.current=undefined;
    setSize({ width: 0, height: 0 });
    setHistory([]);
    setRedo([]);
    setActive('');
    setMaterialSplit(false);
    setReviewApplyPending(false);
    setBoundaryChecks(new Map());
    setHover('');
    setStroke([]);
    setBusy(false);
    client.current?.close();
    client.current = undefined;
    ready.current = false;
    if (source)
      void Promise.all([
        hashSource(source.file),
        createImageBitmap(source.file),
      ])
        .then(([h, bitmap]) => {
          if (epoch === sourceEpoch.current) {
            const scale = Math.min(
              1,
              1600 / bitmap.width,
              1600 / bitmap.height,
            );
            const imageCanvas=document.createElement('canvas');imageCanvas.width=Math.round(bitmap.width*scale);imageCanvas.height=Math.round(bitmap.height*scale);const ctx=imageCanvas.getContext('2d',{willReadFrequently:true})!;ctx.drawImage(bitmap,0,0,imageCanvas.width,imageCanvas.height);photoPixels.current=ctx.getImageData(0,0,imageCanvas.width,imageCanvas.height).data;
            setHash(h);
            setSize({
              width: Math.round(bitmap.width * scale),
              height: Math.round(bitmap.height * scale),
            });
          }
          bitmap.close();
        })
        .catch(() => setMessage('原图读取失败，原有区域没有覆盖。'));
    return () => {
      sourceEpoch.current++;
      client.current?.close();
      client.current = undefined;
      ready.current = false;
    };
  }, [source?.file, hashSource]);
  useEffect(()=>{
    let active=true;setSavedRegions(undefined);setSavedPreview(false);setSavedRegionsMessage('');
    if(!accountId||!hash||!size.width||!size.height)return;
    const owner=accountId,sourceHash=hash;let request=0;
    const refresh=()=>{const ticket=++request;void readConfirmedShoeRegions(owner).then(records=>{if(active&&ticket===request&&ownerRef.current.accountId===owner)setSavedRegions(findConfirmedShoeRegions(records,sourceHash,size.width,size.height));}).catch(error=>{if(active&&ticket===request)setSavedRegionsMessage('已确认分区读取失败，当前范围和原记录保留：'+(error instanceof Error?error.message:'请重试'));});};
    const changed=(event:Event)=>{if((event as CustomEvent).detail?.account===owner)refresh();};refresh();window.addEventListener(CONFIRMED_SHOE_REGIONS_EVENT,changed);
    return()=>{active=false;window.removeEventListener(CONFIRMED_SHOE_REGIONS_EVENT,changed);};
  },[accountId,hash,size.width,size.height]);
  useEffect(()=>{
    const target=savedPreviewCanvas.current,record=savedRegions,file=source?.file,epoch=sourceEpoch.current;let active=true;
    if(!savedPreview||!target||!record||!file||record.sourceHash!==hash)return;
    void createImageBitmap(file).then(bitmap=>{
      if(!active||epoch!==sourceEpoch.current){bitmap.close();return;}
      target.width=record.width;target.height=record.height;const ctx=target.getContext('2d');if(!ctx){bitmap.close();return;}
      ctx.drawImage(bitmap,0,0,record.width,record.height);bitmap.close();const pixels=ctx.getImageData(0,0,record.width,record.height);
      for(const [index,part]of record.map.parts.entries()){
        const bits=decodePartMask(part.mask!),red=(index*73+40)%220,green=(index*113+70)%220,blue=(index*47+160)%220;
        for(let i=0;i<bits.length;i++)if(bits[i]){pixels.data[i*4]=Math.round(pixels.data[i*4]*.68+red*.32);pixels.data[i*4+1]=Math.round(pixels.data[i*4+1]*.68+green*.32);pixels.data[i*4+2]=Math.round(pixels.data[i*4+2]*.68+blue*.32);}
      }
      ctx.putImageData(pixels,0,0);ctx.font=Math.max(15,record.width/55)+'px sans-serif';
      for(const [index,part]of record.map.parts.entries()){const bits=decodePartMask(part.mask!),point=regionMarkerPoint(bits,record.width,record.height,maskBounds(part.mask!));if(!point)continue;const x=point.x*record.width,y=point.y*record.height;ctx.fillStyle='white';ctx.fillRect(x-3,y-18,48,25);ctx.fillStyle='#1747cf';ctx.fillText(regionDisplayLabel(part,index),x,y);}
    }).catch(()=>{if(active)setSavedRegionsMessage('预览原图读取失败，当前分区保持。');});return()=>{active=false;};
  },[savedPreview,savedRegions,source?.file,hash]);
  const validMap = () =>
    mapRef.current?.version === 2
      ? {...mapRef.current,flow:'drawn-regions-v4127' as const}
      : {
          version: 2 as const,
          flow:'drawn-regions-v4127' as const,
          sourceHash: hash,
          viewId: 'left_outer' as const,
          ...size,
          parts: (mapRef.current?.parts || []).map((p) => ({
            ...p,
            points: [],
            mask: p.mask || partPixelMask({ ...mapRef.current!, ...size }, p),
          })),
        };
  const commit = (next: ManualPartMap | undefined) => {
    if (next) next = clipPendingShoeRegions(next);
    if (next && !parseManualPartMap(next)) {
      setMessage('这次选区过小或过于复杂，未覆盖原有区域。');
      return false;
    }
    const previous = mapRef.current === map ? storedMap : mapRef.current;
    setHistory((h) => [...h, previous].slice(-20));
    setRedo([]);
    mapRef.current = next;
    discardChangedBoundaryChecks(next);
    onChange(next);
    return true;
  };
  const inspectPart = (part: ManualShoePart) => {
    if (map && map !== storedMap) commit(map);
    setActive(part.id);
    setHover('');
    setMaterialSplit(false);
  };
  const selectRegion = (part: ManualShoePart) => {
    inspectPart(part);
    lastClick.current = undefined;
    setTool('pick');
    if (part.candidate) setShowCandidates(true);
    setMessage(isLockedShoePart(part) ? '已查看锁定范围。' :
      part.boundaryWarning ? '请先修正范围边界。' :
      needsBoundaryCheck(part) ? '请先核对可设计范围。' :
      part.confirmed ? '已查看已确认范围。' : '请选择实际材质和参与状态。');
  };
  const update = (id: string, patch: Partial<ManualShoePart>) => {
    const m = validMap();
    return commit({
      ...m,
      parts: m.parts.map((p) => {
        if(p.id!==id)return p;
        const next:ManualShoePart={
              ...p,
              ...patch,
              confirmed:patch.confirmed??((patch.material||patch.surface||patch.kind)?false:p.confirmed),
              selected:
                ((patch.material||patch.surface||patch.kind)&&patch.confirmed!==true) || (patch.kind && patch.kind !== 'surface') ||
                patch.material === 'unknown'
                  ? false
                  : (patch.selected ?? p.selected),
              candidate: patch.kind && patch.kind !== 'surface' ? false : (patch.candidate ?? Boolean(p.candidate)),
        };
        if(p.boundaryWarning&&patch.mask&&partMaskIoU(partPixelMask(m,p),patch.mask)<1){
          delete next.boundaryWarning;
          next.confirmed=false;
          next.selected=false;
        }
        return next;
      }),
    });
  };
  const newPart = (
    mask: PartMask,
    extra: Partial<ManualShoePart> = {},
  ): ManualShoePart => ({
    id: crypto.randomUUID(),
    name: '选区 ' + (parts.filter((p) => !p.candidate).length + 1),
    kind: 'surface',
    surface: 'unconfirmed',
    material: 'unknown',
    selected: false,
    confirmed:false,
    designMode:'linked',
    points: [],
    mask,
    regionLabel:String(nextRegionNumber(parts)),
    ...extra,
  });
  const confirmPart=(part:ManualShoePart,participates=true,confirmMaterial=participates)=>{
    try{
      if(participates||confirmMaterial){
        if (isLockedShoePart(part)) throw Error('本区已锁定保留。请先解除本次锁定，再确认参与。');
        if (!part.boundaryWarning && needsBoundaryCheck(part)) throw Error('请先核对可设计边界，再确认材质与参与。');
        partMaterialAction({...part,candidate:false,confirmed:true,selected:true});
        const conflicts=listPartConfirmationConflicts(validMap(),{...part,candidate:false,confirmed:true,selected:true});
        if(participates&&conflicts.length){setActive(part.id);setTool('pick');setMessage('范围 '+displayLabel(part)+' 与范围 '+conflicts.map(c=>displayLabel(parts.find(p=>p.id===c.otherId)!)).join('、')+' 重叠。请先在下方处理；这次确认未保存，原范围保持。');return;}
      }
      if (!update(part.id,{confirmed:true,selected:participates,candidate:false,...(!participates&&part.surface==='unconfirmed'?{surface:'midfoot' as const}:{})})) return;
      if(confirmMaterial&&accountId&&source&&mapRef.current&&part.material!=='unknown'&&part.material!=='composite'){
        const owner=accountId,file=source.file,snapshot=mapRef.current,epoch=sourceEpoch.current;
        const stillCurrent=()=>epoch===sourceEpoch.current&&ownerRef.current.accountId===owner&&ownerRef.current.source===file;
        const saveTicket=++confirmedSaveRequest.current;
        const mayUpdateSaveUI=()=>stillCurrent()&&saveTicket===confirmedSaveRequest.current;
        setSavedRegionsMessage('正在保存这张原鞋的已确认边界与材质…');
        void recordConfirmedShoeRegions(owner,{original:file,map:snapshot,confirmedPartId:part.id,provenance:'user-confirmed',stillCurrent}).then(record=>{if(mayUpdateSaveUI()){setSavedRegions(record);setSavedRegionsMessage('已保存本图已确认边界与材质，可在下次上传同一原图时复用。');}}).catch(error=>{if(mayUpdateSaveUI())setSavedRegionsMessage('本次分区已确认，边界记录未保存；当前范围和旧记录保留：'+(error instanceof Error?error.message:'请重试'));});
        void learnConfirmedMaterial(owner,file,snapshot,part.id).catch(error=>{if(stillCurrent())setMessage('部件已确认，纹理学习记录未保存：'+(error instanceof Error?error.message:'请重试'));});
      }
      const next=parts.find(p=>p.id!==part.id&&!p.candidate&&p.kind==='surface'&&!p.confirmed);
      setActive(next?.id||'');setMaterialSplit(false);setTool('pick');
      setMessage(participates?'本区材质与参与状态已确认。':'本区已锁定保留。未确认范围已扣除锁定区域。');
    }catch(e){setMessage(e instanceof Error?e.message:'请确认本区材质和范围类型');}
  };
  const confirmRegion=(participates=true)=>{if(current)confirmPart(current,participates);};
  const currentConflicts=useMemo(()=>current&&!currentLocked&&current.material!=='unknown'&&current.surface!=='unconfirmed'?listPartConfirmationConflicts(validMap(),{...current,candidate:false,confirmed:true,selected:true}):[],[map,current?.id,currentLocked]);
  const compatibleOverlaps=useMemo(()=>current&&!currentLocked&&current.material!=='unknown'&&current.surface!=='unconfirmed'?listPartRegionOverlaps(validMap(),{...current,candidate:false,confirmed:true,selected:true}).filter(item=>item.canMerge):[],[map,current?.id,currentLocked]);
  const resolveCurrentOverlap=(action:'subtract'|'merge',otherId?:string)=>{
    if(!current)return;
    try{
      let next:ManualPartMap;
      if(action==='subtract'){
        next=subtractPartConfirmationConflicts(validMap(),current.id);
        const changed=next.parts.find(p=>p.id===current.id);
        if(current.boundaryWarning&&changed&&partMaskIoU(partMask(current),partMask(changed))<1){
          next={...next,parts:next.parts.map(p=>{
            if(p.id!==current.id)return p;
            const revised={...p};delete revised.boundaryWarning;return revised;
          })};
        }
      }
      else{
        partMaterialAction({...current,candidate:false,confirmed:true,selected:true});
        if(currentConflicts.length)throw Error('请先处理与不同任务、保留范围或保护件的重叠，再合并同类任务。');
        const m=validMap();
        next=mergeLinkedPartRegions({...m,parts:m.parts.map(p=>p.id===current.id?{...p,candidate:false,confirmed:true,selected:true}:p)},[current.id,otherId!]);
      }
      commit(next);setActive(next.parts.some(p=>p.id===current.id)?current.id:next.parts.find(p=>p.id===otherId)?.id||'');setTool('pick');
      setMessage(action==='subtract'?'已仅从本区减去重叠，其他区域保持；请检查边界后重新确认材质与参与。可撤销。':'已合为同一联动范围；请检查材质、边界和任务后重新确认。可撤销。');
    }catch(e){setMessage(e instanceof Error?e.message:'未能处理重叠，原范围保持。');}
  };
  const splitCurrentMaterial=(m:ManualPartMap,pieces:PartMask[],retainWarning: 'none' | 'all' = 'none')=>{
    if(!current)return;
    try{
      applyMaterialSplit(splitOptionalMaterialRegions(m,current.id,pieces,retainWarning));
    }catch(e){
      setMessage(e instanceof Error?e.message:'材质拆分失败，原范围保持。');
    }
  };
  const applyMaterialSplit = (result: {map: ManualPartMap; children: ManualShoePart[]}) => {
    if (!commit(result.map)) return;
    setActive(result.children[0].id);
    setHover('');
    setMaterialSplit(false);
    setTool('pick');
    setMessage('已按可见边界分开。只确认想设计的范围及其实际材质。');
  };
  const applyInset = (insetId?: string, drawnMask?: PartMask) => {
    if (!current) return;
    try {
      applyMaterialSplit(splitVisibleMaterialInset(validMap(), current.id, drawnMask, insetId));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '材质分区未应用。');
    }
  };
  const startMaterialSplit = () => {
    if (!current || currentLocked) return;
    const currentMap = validMap();
    if (!embeddedShoeRegions(currentMap, current).length) {
      const pieces = splitPartMask(partMask(current));
      if (pieces.length > 1) {
        splitCurrentMaterial(currentMap, pieces, 'all');
        return;
      }
    }
    if (current.confirmed && !update(current.id,{material:'unknown',confirmed:false,selected:false})) return;
    setMaterialSplit(true);
    setTool('pick');
    setMessage('选择一个已找到的内片边界，或在原图圈出其中一块材质。');
  };
  const partMask = (p: ManualShoePart) =>
    p.mask || partPixelMask({ ...map!, ...size }, p);
  const toPoint = (e: PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(0.999999, (e.clientX - r.left) / r.width)),
      y: Math.max(0, Math.min(0.999999, (e.clientY - r.top) / r.height)),
    };
  };
  const hitRegions = useMemo(
    () =>
      parts.filter(showPart)
        .map((p) => {
          const m = p.mask || partPixelMask({ ...map!, ...size }, p);
          return {
            part: p,
            bits: decodePartMask(m),
            mask: m,
            width: m.width,
            height: m.height,
            area: maskArea(m),
          };
        })
        .sort(
          (a, b) =>
            Number(!!a.part.candidate) - Number(!!b.part.candidate) ||
            Number(a.area < size.width * size.height * 0.015) -
              Number(b.area < size.width * size.height * 0.015) ||
            a.area - b.area,
        ),
    [map, size.width, size.height,showCandidates,visibleCandidateIds],
  );
  const markers = useMemo(() => hitRegions.flatMap(({ part, bits, width, height, mask }) => {
    const position = regionMarkerPoint(bits, width, height, maskBounds(mask));
    return position ? [{ part, position }] : [];
  }), [hitRegions]);
  const focusedOverlaps = useMemo(() => {
    if (!map || !current) return [];
    const selected = partPixelMask({ ...map, ...size }, current);
    return parts.filter(part => part.id !== current.id &&
      partMaskIntersectionArea(selected, partPixelMask({ ...map, ...size }, part), 8) >= 8);
  }, [map, current, size]);
  const matches = (point: PartPoint) =>
    hitRegions
      .filter(
        (r) =>
          r.bits[
            Math.floor(point.y * r.height) * r.width +
              Math.floor(point.x * r.width)
          ],
      )
      .map((r) => r.part);
  const pick = (point: PartPoint, cycle = false) => {
    const hits = matches(point);
    if (!hits.length) {
      setMessage(
        '这里没有候选部件，可框选补选；框住大致范围后会寻找内部真实边界。',
      );
      return;
    }
    cycleRef.current = cycle ? (cycleRef.current + 1) % hits.length : 0;
    const p = hits[cycleRef.current];
    lastClick.current = point;
    inspectPart(p);
    if (isLockedShoePart(p)) {
      setMessage('本区已锁定，保留原鞋样子。');
      return;
    }
    if (p.candidate || !p.confirmed || p.material === 'unknown' || p.surface === 'unconfirmed') {
      setMessage(p.boundaryWarning?'请先修正范围边界。':needsBoundaryCheck(p)?'请先核对可设计范围。':'请选择实际材质和参与状态。');
      return;
    }
    setMessage('已查看这个已确认范围。');
  };
  async function ensureModel() {
    if (!source) throw Error('先上传原鞋');
    if (!client.current) client.current = new ShoePartClient(setMessage);
    if (!ready.current) {
      const dims = await client.current.init(source.file);
      if (dims.width !== size.width || dims.height !== size.height)
        throw Error('识别图像尺寸不一致');
      ready.current = true;
    }
    return client.current;
  }
  const applyReviewed=()=>{
    const next=getReviewedShoeRegions(hash,size.width,size.height);
    if(!next){setReviewApplyPending(false);setMessage('这张原图没有可复用的已核分区；请按本鞋实际结构提候选或直接圈选。');return;}
    const locks = validMap().parts.flatMap((part,index) => isLockedShoePart(part) ? [{...part,regionLabel:regionDisplayLabel(part,index)}] : []);
    const lockIds = new Set(locks.map(part => part.id));
    const lockLabels = new Set(locks.map(part => part.regionLabel));
    let nextNumber = nextRegionNumber([...locks, ...next.parts]);
    const candidates = next.parts.filter(part => !lockIds.has(part.id)).map(part => part.regionLabel&&lockLabels.has(part.regionLabel) ? {...part,regionLabel:String(nextNumber++)} : part);
    const revised = clipPendingShoeRegions({...next, parts: [...locks, ...candidates]});
    if (!commit(revised)) return;
    setActive(revised.parts.find(part => !isLockedShoePart(part))?.id||'');setReviewApplyPending(false);setTool('pick');setShowCandidates(true);
    setMessage('已应用这张原图的核边分区。逐片确认实际材质，只选择想设计的部件。');
  };
  const applySavedRegions=()=>{
    if(!savedRegions||savedRegions.sourceHash!==hash)return;
    try{const next=reuseConfirmedShoeRegions(savedRegions,validMap());if(!commit(next))return;setSavedPreview(false);setActive(next.parts.find(part=>part.candidate)?.id||'');setShowCandidates(true);setTool('pick');setMessage('已带入同一原图的边界与材质。请点选本稿参与的范围；当前锁定范围继续优先。本次替换可撤销。');}catch(error){setSavedRegionsMessage(error instanceof Error?error.message:'已确认分区未应用，当前范围保持。');}
  };
  const requestReviewed=()=>{if(value!==undefined){setReviewApplyPending(true);setMessage('应用已核分区会替换当前原图的设计范围。请确认后应用。');}else applyReviewed();};
  async function automatic(mode:'macro'|'details'='macro') {
    if (!hash || !source) return;
    if(mode==='macro'&&reviewed&&!validMap().parts.some(part=>!isLockedShoePart(part))){requestReviewed();return;}
    const epoch = sourceEpoch.current;
    setBusy(true);
    try {
      const c = await ensureModel(),
        found = await (mode==='details'?c.automaticDetails():c.automatic());
      if (epoch !== sourceEpoch.current) return;
      const m = validMap();
      const items = found.map(item => ({...item, mask: clipShoeDesignMask(m, item.mask)})).filter(item => maskArea(item.mask) >= 8);
      const confirmed = m.parts.filter((p) => !p.candidate||(mode==='details'&&!p.id.startsWith('detail_'))),
        organized=mode==='details'?organizePartCandidates(items,confirmed.filter(p=>!p.candidate).map(partMask)):{primary:items,alternatives:[]},
        candidates = [...organized.primary,...organized.alternatives]
          .slice(0, 100 - confirmed.length)
          .map((item, i) =>
            newPart(item.mask, {
              id:(mode==='details'?'detail_':item.alternative?'macro_alt_':'macro_')+crypto.randomUUID(),
              name: (mode==='details'?'细节边界备选 '+(i+1):item.hint||'整部件候选 '+(i+1)).slice(0,40),
              ...(item.boundaryWarning?{boundaryWarning:item.boundaryWarning}:{}),
              regionLabel:String(nextRegionNumber(confirmed)+i),
              candidate: true,
              selected: false,
            }),
          );
      commit({ ...m, parts: [...confirmed, ...candidates] });
      setShowCandidates(true);
      setTool('pick');
      const needsRepair=candidates.filter(part=>part.boundaryWarning).length;
      setMessage(
        mode==='details'?`已增加${candidates.length}个细节边界备选，可在高级设置查看。`:
          `已按原图自动提取部件。点选并核对想设计的范围。${needsRepair?`另有${needsRepair}个边界待拆，核对前不会提供材质建议。`:''}`,
      );
    } catch (e) {
      client.current?.close();
      client.current = undefined;
      ready.current = false;
      setMessage(
        e instanceof Error ? e.message : '本机分区失败，原有选择保持。',
      );
    } finally {
      if (epoch === sourceEpoch.current) setBusy(false);
    }
  }
  async function smart(points: PartPoint[]) {
    const epoch = sourceEpoch.current,
      subtract = tool === 'box-sub' || tool === 'point-sub';
    if (subtract && !current) {
      setMessage('先在下方选中一个要修边的部件。');
      return;
    }
    setBusy(true);
    try {
      const c = await ensureModel();
      let prompts: { x: number; y: number; add: boolean }[] = [],
        box;
      if (tool.startsWith('box')) {
        const a = points[0],
          b = points.at(-1)!;
        if (Math.abs(a.x - b.x) < 0.004 || Math.abs(a.y - b.y) < 0.004)
          throw Error('框太小，请框住需要的部件范围');
        box = {
          x0: Math.min(a.x, b.x),
          y0: Math.min(a.y, b.y),
          x1: Math.max(a.x, b.x),
          y1: Math.max(a.y, b.y),
        };
      } else {
        if (current) {
          const m = partMask(current),
            bits = decodePartMask(m),
            b = maskBounds(m);
          let best = -1,
            distance = Infinity;
          for (let i = 0; i < bits.length; i++)
            if (bits[i]) {
              const d =
                ((i % m.width) - m.width * (b.x + b.width / 2)) ** 2 +
                (Math.floor(i / m.width) - m.height * (b.y + b.height / 2)) **
                  2;
              if (d < distance) {
                distance = d;
                best = i;
              }
            }
          if (best >= 0)
            prompts.push({
              x: (best % m.width) / m.width,
              y: Math.floor(best / m.width) / m.height,
              add: true,
            });
        }
        prompts.push({ ...points.at(-1)!, add: !subtract });
      }
      const found = await c.predict(prompts, box);
      if (epoch !== sourceEpoch.current) return;
      const m = validMap();
      const candidates = found.map(item => currentLocked ? item : {...item, mask: clipShoeDesignMask(m, item.mask)}).filter(
        (r) => maskArea(r.mask) >= 8,
      );
      if (!candidates.length)
        throw Error('本次没有形成有效轮廓，可改用画笔补选/减选');
      candidates.sort(
        (a, b) =>
          b.score +
          (current?.mask ? partMaskIoU(current.mask, b.mask) * 0.4 : 0) -
          (a.score +
            (current?.mask ? partMaskIoU(current.mask, a.mask) * 0.4 : 0)),
      );
      let mask = candidates[0].mask;
      if (current?.mask)
        mask = combinePartMasks(
          [current.mask, mask],
          tool === 'point-sub' ? 'intersect' : subtract ? 'subtract' : 'add',
        );
      if (!currentLocked) mask = clipShoeDesignMask(m, mask);
      if (maskArea(mask) < 8)
        throw Error('减选后没有剩余部件；原选区保留，可直接删除这片');
      if (current) update(current.id, { mask, points: [], candidate: false });
      else {
        const p = newPart(mask);
        p.selected = p.material !== 'unknown' && p.surface !== 'unconfirmed';
        commit({ ...m, parts: [...m.parts, p] });
        setActive(p.id);
      }
      setMessage('选区已更新；可撤销。请查看边缘，模型建议仍需核对。');
    } catch (e) {
      if (!ready.current) {
        client.current?.close();
        client.current = undefined;
      }
      setMessage(e instanceof Error ? e.message : '修边失败，原有区域保持');
    } finally {
      if (epoch === sourceEpoch.current) setBusy(false);
    }
  }
  function finishStroke(points: PartPoint[]) {
    if (!points.length) return;
    if(tool==='lasso'&&pending){setActive(pending.id);setMessage('请先确认本区位置和材质，再画下一块。');return;}
    if (tool === 'pick') {
      pick(points[0]);
      return;
    }
    if (tool.startsWith('box') || tool.startsWith('point')) {
      void smart(points);
      return;
    }
    const m = validMap(),
      base = current
        ? partMask(current)
        : encodePartMask(
            new Uint8Array(size.width * size.height),
            size.width,
            size.height,
          ),
      painted = tool==='lasso' || tool==='material-inset' ? polygonPartMask(points.filter((_,i)=>i%Math.max(1,Math.ceil(points.length/64))===0),size.width,size.height) : paintPartMask(
        base,
        points,
        tool === 'split' ? 1 / size.width : radius / size.width,
        tool === 'brush-add',
      );
    if (tool === 'material-inset') {
      applyInset(undefined, painted);
      return;
    }
    const blockedParts=currentLocked ? [] : m.parts.filter(isLockedShoePart);
    const blocked=blockedParts.length?combinePartMasks(blockedParts.map(partMask)):undefined;
    const corrected=autoEdge && photoPixels.current && ['brush-add','lasso'].includes(tool)?refineDrawnSelection(painted,photoPixels.current,blocked):undefined;
    const refined = corrected?.mask || painted;
    const mask = currentLocked ? refined : clipShoeDesignMask(m, refined);
    if (maskArea(mask) < 8) {
      setMessage('扣除锁定区域后范围过小，请在可设计区域重新圈选。');
      return;
    }
    if (tool === 'split') {
      const pieces = splitPartMask(mask);
      if (pieces.length < 2) {
        setMessage('分界线尚未贯穿部件；原选区保持。');
        return;
      }
      if (!current) return;
      if(materialSplit){splitCurrentMaterial(m,pieces);return;}
      commit({
        ...m,
        parts: [
          ...m.parts.filter((p) => p.id !== current.id),
          ...pieces.map((mask, i) => {
            const child:ManualShoePart={...current,id:crypto.randomUUID(),name:current.name+'-'+(i+1),mask,points:[],candidate:false};
            if(current.boundaryWarning){delete child.boundaryWarning;child.confirmed=false;child.selected=false;}
            return child;
          }),
        ],
      });
      setActive('');
      return;
    }
    if (current&&tool!=='lasso') update(current.id, { mask, points: [], candidate: false });
    else {
      const p = newPart(mask);
      commit({ ...m, parts: [...m.parts, p] });
      setActive(p.id);
    }
    setMessage(tool==='lasso'?'已圈出完整范围，请在下方分别确认本区位置和实际材质，然后点“确认本区并画下一块”。':corrected?.changed?`已按照片边缘小幅修正${corrected.changed}个边界像素；可撤销。`:'已保存你画的范围；不明确的边缘保持手画结果，可补选、减选或撤销。');
  }
  const highlightedPart = materialSplit && hover
    ? parts.find(part => part.id === hover) || current
    : current || (tool === 'pick' ? parts.find(part => part.id === hover) : undefined);
  const visibleMarkers = useMemo(() => {
    if (!current || !highlightedPart || !map) return markers;
    const focusedMarker = markers.find(({ part }) => part.id === highlightedPart.id);
    if (focusedMarker) return [focusedMarker];
    const mask = partPixelMask({ ...map, ...size }, highlightedPart);
    const position = regionMarkerPoint(decodePartMask(mask), mask.width, mask.height, maskBounds(mask));
    return position ? [{ part: highlightedPart, position }] : [];
  }, [current, highlightedPart, map, markers, size]);
  useEffect(() => {
    const c = canvas.current;
    if (!open || !c || !size.width) return;
    c.width = size.width;
    c.height = size.height;
    const ctx = c.getContext('2d');
    if (!ctx || !highlightedPart || !map) return;
    const entry = hitRegions.find(({ part }) => part.id === highlightedPart.id);
    const pixels = entry?.bits || decodePartMask(partMask(highlightedPart));
    const data = ctx.createImageData(c.width, c.height);
    for (let i = 0; i < pixels.length; i++) {
      if (!pixels[i]) continue;
      const x = i % c.width;
      const edge = x === 0 || x === c.width - 1 || !pixels[i - 1] || !pixels[i + 1] ||
        !pixels[i - c.width] || !pixels[i + c.width];
      data.data[i * 4 + 3] = edge ? 225 : 88;
    }
    ctx.putImageData(data, 0, 0);
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = regionAppearance.get(highlightedPart.id)!.color;
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.globalCompositeOperation = 'source-over';
  }, [highlightedPart, hitRegions, map, regionAppearance, size, open]);
  const mutateHistory = (undo: boolean) => {
    const list = undo ? history : redo;
    if (!list.length) return;
    const next = list.at(-1);
    if (undo) {
      setHistory(list.slice(0, -1));
      setRedo((r) => [...r, storedMap]);
    } else {
      setRedo(list.slice(0, -1));
      setHistory((h) => [...h, storedMap]);
    }
    mapRef.current = next;
    discardChangedBoundaryChecks(next);
    onChange(next);
    setActive('');
    setMaterialSplit(false);
    setTool('pick');
  };
  const confirmed = parts.filter((p) => !p.candidate),
    designRegions = confirmed.filter(part => !isLockedShoePart(part)),
    lockedRegions = confirmed.filter(isLockedShoePart),
    selected = confirmed.filter((p) => p.selected),
    canMergeSelected=selected.length>=2&&selected.every(p=>p.confirmed&&p.material!=='unknown'&&p.surface!=='unconfirmed'&&(p.designMode||'linked')==='linked'&&sameManualPartTask(selected[0],p));
  return (
    <details
      className="sf4-surface-selector smart-part-picker"
      open={open}
      onToggle={(e) => setOpen(e.currentTarget.open)}
      style={{ margin: '16px 0' }}
    >
      <summary style={{ fontWeight: 700, cursor: 'pointer' }}>
        部件候选与材质确认{map ? ` · 已选${selected.length}片` : ''}
      </summary>
      {open && (
        <>
          <style>{`.smart-part-picker button,.smart-part-picker select,.smart-part-picker input[type=text]{border:1px solid #bac5b7;border-radius:6px;padding:8px;background:#fff;color:#243328}.smart-part-picker button{cursor:pointer}.smart-part-picker button:disabled{opacity:.45;cursor:default}.smart-part-picker button[aria-pressed=true]{border-color:#245bff;background:#e9efff;color:#1747cf}.smart-part-picker .sp-tools{display:flex;gap:7px;flex-wrap:wrap;margin:10px 0}.smart-part-picker .sp-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:10px;border-bottom:1px solid #d5ddd0}.smart-part-picker .sp-row.active{background:#eef4ff}.smart-part-picker button:focus-visible,.smart-part-picker canvas:focus-visible{outline:2px solid #245bff;outline-offset:2px}`}</style>
          <p>
            点选原鞋上的部件，逐片确认材质与是否参与设计。覆件和露出的网面各自确认。候选数量按本鞋结构，不固定为6个。混材可拆开分别选，漏选或边界不准可用框选修正。
          </p>
          <div className="sp-tools"><small>材质只绑定当前编号，不把全鞋多选材料套给每块。候选范围须本人确认；换图不套旧边界。</small></div>
          {accountId&&<MaterialLearningPanel key={accountId} accountId={accountId} source={source} map={map} eligiblePartIds={parts.filter(part=>!needsBoundaryCheck(part)).map(part=>part.id)} history={learningHistory} onSuggestions={setMaterialSuggestions} onFill={(sourceHash,fills)=>{
            const currentMap=mapRef.current;if(!currentMap||currentMap.sourceHash!==sourceHash)return;let changed=false;
            const updated=currentMap.parts.map(part=>{const fill=fills.find(item=>item.id===part.id);if(!fill||part.material!=='unknown'||part.confirmed||part.boundaryWarning||needsBoundaryCheck(part)||isLockedShoePart(part)||!sameBoundary(part.mask,fill.mask))return part;changed=true;return {...part,material:fill.material as ManualShoePart['material']};});
            if(changed)commit({...currentMap,parts:updated});
          }}/>}
          {savedRegionsMessage&&<p role="status" aria-label="已确认边界保存状态">{savedRegionsMessage}</p>}
          {savedRegions&&savedRegions.sourceHash===hash&&<div aria-label="本机已确认边界与材质" className="sp-row"><b>同一原图已确认 · {savedRegions.map.parts.length}个范围</b><span>保存的是你确认的边界与材质，换鞋或换角度不套用。</span><button type="button" disabled={busy} onClick={()=>setSavedPreview(true)}>预览已确认边界与材质</button>{savedPreview&&<div style={{flexBasis:'100%'}} aria-label="已确认分区预览"><p>仅预览保存快照，当前范围保持。应用后替换本图范围，保留当前锁定区域；可撤销。</p><canvas ref={savedPreviewCanvas} aria-label="同原图保存边界预览图" style={{width:'100%',maxWidth:900,height:'auto',background:'white'}}/><ul>{savedRegions.map.parts.map((part,index)=><li key={part.id}>范围 {regionDisplayLabel(part,index)} · {part.name} · {part.kind!=='surface'?PROTECTED_PART_KINDS[part.kind]:part.material==='unknown'?'保留原样':materialName(part.material)}{isLockedShoePart(part)?' · 保留':''}</li>)}</ul><button type="button" disabled={busy} onClick={applySavedRegions}>应用此图已确认范围</button><button type="button" onClick={()=>setSavedPreview(false)}>关闭预览，保留当前范围</button></div>}</div>}
          {reviewed&&<div aria-label="已核本鞋分区" className="sp-row"><b>已核本鞋 · {reviewed.parts.length}个实际范围</b><span>按这张原图核过边界。逐片确认实际材质，只选本稿需要设计的部件。</span><button type="button" disabled={busy} onClick={requestReviewed}>应用已核本鞋分区</button>{reviewApplyPending&&<div role="alert" style={{flexBasis:'100%'}}><p>将替换当前原图的设计范围，保留已锁定区域。本次替换可撤销。</p><button type="button" disabled={busy} onClick={applyReviewed}>确认替换当前分区</button><button type="button" disabled={busy} onClick={()=>setReviewApplyPending(false)}>保留当前分区</button></div>}</div>}
          <div className="sp-tools">
            <button
              type="button"
              disabled={!hash || busy}
              onClick={() => void automatic()}
            >
              从原图提取部件
            </button>
            {busy && (
              <button
                type="button"
                onClick={() => {
                  sourceEpoch.current++;
                  client.current?.close();
                  client.current = undefined;
                  ready.current = false;
                  setBusy(false);
                  setMessage('已取消，原有选择仍保留');
                }}
              >
                取消识别
              </button>
            )}
            <button
              type="button"
              disabled={!history.length || busy}
              onClick={() => mutateHistory(true)}
            >
              撤销
            </button>
            <button
              type="button"
              disabled={!redo.length || busy}
              onClick={() => mutateHistory(false)}
            >
              重做
            </button>
            <button type="button" disabled={busy||!hash||!!pending} onClick={()=>{setMaterialSplit(false);setActive('');setTool('lasso');setMessage('沿真实部件边缘圈出一块，完成后确认本区材质。');}}>我直接圈范围</button>
            <button type="button" aria-expanded={advanced} onClick={()=>{if(advanced&&current?.candidate&&!primaryCandidates.some(part=>part.id===current.id)){setActive('');setHover('');setMaterialSplit(false);setTool('pick');}setAdvanced(v=>!v);}}>{advanced?'收起修边与高级设置':'修边与高级设置'}</button>
            {advanced&&<button type="button" disabled={!hash||busy} onClick={()=>void automatic('details')}>查找细节备选（高级）</button>}
            {advanced&&<label>
              <input
                type="checkbox"
                checked={showCandidates}
                onChange={(e) => {
                  setShowCandidates(e.target.checked);
                  if (!e.target.checked && current?.candidate) setActive('');
                  setHover('');
                }}
              />
              显示候选编号
            </label>}
          </div>
          <div className="sp-tools">
            {Object.entries(toolNames).filter(([id])=>advanced||['lasso','pick'].includes(id)).map(([id, label]) => (
              <button
                key={id}
                type="button"
                aria-pressed={tool === id}
                disabled={
                  busy ||
                  !hash ||
                  (['box-sub', 'point-sub', 'brush-sub', 'split'].includes(
                    id,
                  ) &&
                    !current)
                }
                onClick={() => {
                  setMaterialSplit(false);setTool(id as Tool);if(id==='lasso')setActive('');
                  setMessage(
                    label + '：在原图操作。修边只改变选区，不在鞋上绘制线条。',
                  );
                }}
              >
                {label}
              </button>
            ))}
            {advanced&&<button
              type="button"
              disabled={busy || !lastClick.current}
              onClick={() => lastClick.current && pick(lastClick.current, true)}
            >
              切换同位置候选
            </button>}
            {advanced&&<button
              type="button"
              disabled={busy||!!pending}
              onClick={() => {
                setActive('');
                setTool('lasso');
                setMessage('在原图画出新的局部选区；不改变其他部件。');
              }}
            >
              新增独立区域
            </button>}
          </div>
          {advanced&&<div className="sp-tools">
            <label><input type="checkbox" checked={autoEdge} onChange={e=>setAutoEdge(e.target.checked)}/>自动小幅修边</label><small>已选材料：{materials.map(materialName).join('、')||'尚未选择'}；不自动套给每一块。</small>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.75, z - 0.25))}
            >
              缩小
            </button>
            <span>{Math.round(zoom * 100)}%</span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(5, z + 0.5))}
            >
              放大
            </button>
            <label>
              画笔大小{' '}
              <input
                type="range"
                min="1"
                max="60"
                value={radius}
                onChange={(e) => setRadius(Number(e.target.value))}
              />
              {radius}像素
            </label>
          </div>}
          {source && parts.length > 0 && <div className="sp-tools">
            {current ? <>
              <strong>仅显示范围 {displayLabel(current)}</strong>
              <button type="button" disabled={busy} onClick={() => {
                setActive('');
                setHover('');
                setMaterialSplit(false);
                setTool('pick');
                setMessage('');
              }}>查看全部编号</button>
              {focusedOverlaps.length > 0 && <span aria-label="当前范围相交编号">
                与范围 {focusedOverlaps.map(displayLabel).join('、')} 有重叠
              </span>}
            </> : <small>点击图上或列表中的编号查看对应范围。</small>}
          </div>}
          {source ? (
            <div
              style={{
                overflow: 'auto',
                maxHeight: 750,
                border: '1px solid #c6d0c0',
                background: 'white',
              }}
            >
              <div
                style={{
                  position: 'relative',
                  width: zoom * 100 + '%',
                  minWidth: '75%',
                  touchAction: tool === 'pick' ? 'auto' : 'none',
                }}
              >
                <img
                  alt="用于结构分区的原鞋"
                  src={source.url}
                  draggable={false}
                  style={{ display: 'block', width: '100%' }}
                />
                <canvas
                  ref={canvas}
                  aria-label="原鞋结构选区操作图"
                  style={{
                    position: 'absolute',
                    inset: 0,
                    width: '100%',
                    height: '100%',
                    cursor: busy
                      ? 'wait'
                      : tool === 'pick'
                        ? 'pointer'
                        : 'crosshair',
                  }}
                  onPointerDown={(e) => {
                    if (busy || e.button !== 0) return;
                    if(tool==='lasso'&&pending){setActive(pending.id);setMessage('先确认当前区域的位置和材质，再画下一块。');return;}
                    e.currentTarget.setPointerCapture(e.pointerId);
                    pointsRef.current = [toPoint(e)];
                    setStroke(pointsRef.current);
                  }}
                  onPointerMove={(e) => {
                    if (busy) return;
                    const point = toPoint(e);
                    if (pointsRef.current.length) {
                      pointsRef.current = [...pointsRef.current, point];
                      setStroke(pointsRef.current);
                    } else if (tool === 'pick' && !current) {
                      const hit = matches(point)[0];
                      setHover(hit?.id || '');
                    }
                  }}
                  onPointerUp={(e) => {
                    if (busy) return;
                    const points = pointsRef.current;
                    pointsRef.current = [];
                    setStroke([]);
                    setHover('');
                    if (e.currentTarget.hasPointerCapture(e.pointerId))
                      e.currentTarget.releasePointerCapture(e.pointerId);
                    finishStroke(points);
                  }}
                  onPointerCancel={() => {
                    pointsRef.current = [];
                    setStroke([]);
                    setHover('');
                  }}
                  onPointerLeave={() => { if (!pointsRef.current.length) setHover(''); }}
                />
                {visibleMarkers.map(({ part, position }) => {
                  const { color, label } = regionAppearance.get(part.id)!;
                  return <button
                    key={part.id}
                    type="button"
                    aria-label={'在原图选择范围 ' + label}
                    aria-pressed={active === part.id}
                    title={part.name}
                    disabled={busy || tool !== 'pick'}
                    style={{
                      position: 'absolute', left: position.x * 100 + '%', top: position.y * 100 + '%',
                      transform: 'translate(-50%, -50%)', minWidth: 25, height: 25, padding: '0 5px',
                      borderRadius: 16, border: '2px solid white', background: color, color: 'white',
                      fontSize: 13, fontWeight: 700, lineHeight: '21px', boxShadow: '0 1px 4px #0005',
                      pointerEvents: tool === 'pick' ? 'auto' : 'none',
                    }}
                    onClick={() => selectRegion(part)}
                  >{label}</button>;
                })}
                {stroke.length > 0 && (
                  <svg
                    viewBox="0 0 100 100"
                    preserveAspectRatio="none"
                    style={{
                      position: 'absolute',
                      inset: 0,
                      width: '100%',
                      height: '100%',
                      pointerEvents: 'none',
                    }}
                  >
                    {tool.startsWith('box') ? (
                      <rect
                        x={Math.min(stroke[0].x, stroke.at(-1)!.x) * 100}
                        y={Math.min(stroke[0].y, stroke.at(-1)!.y) * 100}
                        width={Math.abs(stroke[0].x - stroke.at(-1)!.x) * 100}
                        height={Math.abs(stroke[0].y - stroke.at(-1)!.y) * 100}
                        fill="#245bff22"
                        stroke="#245bff"
                        strokeWidth=".3"
                      />
                    ) : (
                      <polyline
                        points={stroke
                          .map((p) => `${p.x * 100},${p.y * 100}`)
                          .join(' ')}
                        fill="none"
                        stroke={tool.includes('sub') ? '#d6453d' : '#245bff'}
                        strokeWidth={Math.max(
                          0.25,
                          (radius / size.width) * 200,
                        )}
                        strokeLinecap="round"
                      />
                    )}
                  </svg>
                )}
              </div>
            </div>
          ) : (
            <p>上传左外侧原鞋照片后可寻找结构部件。</p>
          )}
          {value !== undefined && !map && hash && (
            <p role="alert">
              旧分区不属于当前原图或不可读，未自动套用。可清除旧分区后重新绘制。
            </p>
          )}
          <p role="status" style={{ minHeight: 25 }}>
            {message}
          </p>
          {lockedSelections.length>0&&<p role="alert">已确认设计范围 {lockedSelections.map(part=>displayLabel(part)).join('、')} 与锁定区域有交叠。生成时以锁定范围优先，也可点选原范围修边。</p>}
          {parts.some(p=>p.candidate)&&<div aria-label="主要候选范围"><b>整部件候选 · {primaryCandidates.length}个</b><p>核对边界后，再确认想设计的范围和实际材质。包含独立嵌片时，可先分开材质。</p><div className="sp-tools">{primaryCandidates.map(p=><button type="button" key={p.id} disabled={busy} aria-label={'选择候选范围 '+displayLabel(p)} aria-pressed={active===p.id} style={regionButtonStyle(p)} onClick={()=>selectRegion(p)}>范围 {displayLabel(p)}{materialSuggestions[p.id]?.candidates.length?` · ${materialCandidateNames(materialSuggestions[p.id])}`:''}</button>)}</div>{alternativeCandidates.length>0&&!advanced&&<small>另有{alternativeCandidates.length}个边界备选，可在“修边与高级设置”查看。</small>}</div>}
          {advanced&&alternativeCandidates.length>0&&<details open aria-label="其他候选范围"><summary>其他边界备选 · {alternativeCandidates.length}个</summary><div className="sp-tools">{alternativeCandidates.map(p=><button type="button" key={p.id} disabled={busy} aria-label={'选择候选范围 '+displayLabel(p)} aria-pressed={active===p.id} style={regionButtonStyle(p)} onClick={()=>selectRegion(p)}>范围 {displayLabel(p)}{materialSuggestions[p.id]?.candidates.length?` · ${materialCandidateNames(materialSuggestions[p.id])}`:''}</button>)}</div></details>}
          {map?.version === 1 && (
            <>
              <button
                type="button"
                onClick={() => {
                  commit(validMap());
                  setMessage('原轮廓已转为可修边选区，旧设计稿保持。');
                }}
              >
                把已有轮廓转为可修边选区
              </button>
              {legacy}
            </>
          )}
          {advanced&&<div className="sp-tools">
            <button
              type="button"
              disabled={busy || !canMergeSelected}
              onClick={() => {
                try{
                  const next=mergeLinkedPartRegions(validMap(),selected.map(p=>p.id));
                  commit(next);setActive(selected[0].id);setTool('pick');
                  setMessage('已合并相同材质、位置和联动任务的范围；请检查新边界并重新确认参与。可撤销。');
                }catch(e){setMessage(e instanceof Error?e.message:'本次未合并，原范围保持。');}
              }}
            >
              合并已选同类部件
            </button>
            <button
              type="button"
              disabled={!current || busy}
              onClick={() => {
                if (!current) return;
                const pieces = splitPartMask(partMask(current));
                if (pieces.length < 2) {
                  setMessage('这片是连续区域，可用画线拆分工具指定分界。');
                  return;
                }
                const m = validMap();
                commit({
                  ...m,
                  parts: [
                    ...m.parts.filter((p) => p.id !== current.id),
                    ...pieces.map((mask, i) => ({
                      ...current,
                      id: crypto.randomUUID(),
                      name: current.name + '-' + (i + 1),
                      mask,
                      points: [],
                      candidate: false,
                    })),
                  ],
                });
                setActive('');
              }}
            >
              拆开不相连区域
            </button>
          </div>}
          {current && (
            <div className="sp-row active">
              <b>范围 {displayLabel(current)} · {currentLocked?'已锁定保留':current.confirmed?'已确认':'请核对范围'}</b>
              {currentLocked && <>
                <small>{current.kind === 'surface' ? '本区保持原鞋样子。' : PROTECTED_PART_KINDS[current.kind] + ' · 本区保留原样'}</small>
                {current.kind === 'surface' && <button type="button" disabled={busy} onClick={() => {
                  if (update(current.id, { confirmed: false, selected: false, candidate: true })) {
                    setMessage('已解除本次锁定。请核对范围及实际材质后确认参与。');
                  }
                }}>解除本次锁定</button>}
                {current.kind === 'outsole' && <>
                  <small>如果这一块是与外底分开的非接地鞋帮，可更正部位后选材质。</small>
                  <button type="button" disabled={busy} onClick={() => {
                    if (!update(current.id, { kind: 'surface', surface: 'sidewall', material: 'unknown',
                      confirmed: false, selected: false, candidate: true })) return;
                    setTool('pick');
                    setMessage('已更正为非接地鞋帮。请核对边界、选择实际材质并确认参与设计。');
                  }}>更正为非接地鞋帮</button>
                </>}
              </>}
              {!currentLocked&&current.boundaryWarning&&<p role="alert" style={{flexBasis:'100%'}}>范围待修正 · {current.boundaryWarning}。请先拆分或修边，再确认材质与参与。</p>}
              {currentNeedsBoundaryCheck&&!materialSplit&&!current.boundaryWarning&&<div style={{flexBasis:'100%'}}>
                <p>先核对轮廓，把鞋舌、鞋带、领口、原标和接地外底留在设计范围外。</p>
                <button type="button" disabled={busy||!current.mask} onClick={()=>{
                  if (!current.mask || current.boundaryWarning) return;
                  setBoundaryChecks(previous => new Map(previous).set(current.id,{sourceHash:hash,mask:current.mask!}));
                  setMessage('请选择本区的实际材质。');
                }}>范围已核对，继续选材质</button>
              </div>}
              {showMaterialControls&&<label>部位 <select aria-label="当前范围类型" disabled={busy} value={current.surface} onChange={e=>update(current.id,{surface:e.target.value as ManualShoePart['surface']})}><option value="unconfirmed">请确认本区位置</option>{Object.keys(PART_SURFACES).map(id=><option key={id} value={id}>{regionPositionName(id)}</option>)}</select></label>}
              {showMaterialControls&&current.surface==='sidewall'&&<small role="note">{current.material==='leather'
                ? '非接地皮革嵌片，仅当前像素区。周围橡胶主体需扣除此片，接地外底继续保护。'
                : '鞋帮按实际材质选择中底泡棉、橡胶或独立皮革嵌片。'}</small>}
              {advanced&&<>{!currentLocked&&<><label>设计方式 <select aria-label="当前选区设计方式" disabled={busy} value={current.designMode||'linked'} onChange={e=>update(current.id,{designMode:e.target.value as 'linked'|'independent'})}><option value="linked">跟随整体 · 联动设计</option><option value="independent">单独设计</option></select></label>{(current.designMode||'linked')==='linked'&&<label>联动组 <input aria-label="联动组" type="text" maxLength={20} value={current.designGroup||'整体'} onChange={e=>update(current.id,{designGroup:e.target.value||'整体'})}/></label>}<label>本区要求 <input aria-label="选区设计要求" type="text" maxLength={160} value={current.designNote||''} placeholder="例如：圆形图案，蓝色；只用于本区" onChange={e=>update(current.id,{designNote:e.target.value})}/></label></>}
              <input
                aria-label="当前部件名称"
                disabled={busy}
                type="text"
                maxLength={40}
                value={current.name}
                onChange={(e) => {
                  if (e.target.value.trim())
                    update(current.id, { name: e.target.value });
                }}
              />
              <select
                aria-label="当前部件保护类型"
                disabled={busy}
                value={
                  current.kind
                }
                onChange={(e) => {
                  const key = e.target.value;
                  if (key === 'surface')
                    update(current.id, {
                      kind:'surface',
                      surface: 'unconfirmed',
                      confirmed:false,
                      candidate:true,
                      selected: false,
                    });
                  else
                    update(current.id, {
                      kind: key as ManualShoePart['kind'],
                      confirmed:true,
                      selected: false,
                    });
                }}
              >
                <option value="surface">鞋身范围 · 位置在上方确认</option>
                {Object.entries(PROTECTED_PART_KINDS).map(([id, label]) => (
                  <option key={id} value={id}>
                    {label} · 保护／独立权限
                  </option>
                ))}
              </select>
              </>}
              {showMaterialControls&&materialSuggestions[current.id]&&<><p style={{flexBasis:'100%'}} aria-label="当前部件材质分析"><b>材质候选 · {materialCandidateNames(materialSuggestions[current.id])}</b><br/>{materialSuggestions[current.id].reason}<br/><small>{materialSuggestions[current.id].model?'固定训练模型的外观初判，排序分数不是准确率。':materialSuggestions[current.id].evidence.slice(0,2).map(item=>item.sourceLabel||'你确认的原鞋').join('；')}</small></p><MaterialCandidateDetail source={source} suggestion={materialSuggestions[current.id]}/></>}
              {showMaterialControls&&<><select
                aria-label="当前部件材质"
                disabled={busy}
                value={current.material}
                onChange={(e) => {
                  const material=e.target.value as ManualShoePart['material'];
                  update(current.id,{material,...(material==='foam'?{surface:'sidewall' as const}:current.surface==='unconfirmed'&&material!=='unknown'&&material!=='rubber'?{surface:'midfoot' as const}:{})});
                  if(material==='rubber'&&current.surface==='unconfirmed')setMessage('橡胶可能是鞋面覆件或中底侧面，请在位置归组中确认；接地外底仍不开放。');
                }}
              >
                <option value="unknown">实际材质待确认</option>
                {Object.keys(PART_MATERIALS).filter(id=>id!=='composite'||current.material==='composite').map(id => (
                  <option key={id} value={id}>{materialName(id)}</option>
                ))}
              </select>
              <label>
                <input
                  type="checkbox"
                  disabled={
                    !current.confirmed || current.kind !== 'surface' ||
                    current.material === 'unknown' ||
                    current.surface === 'unconfirmed'
                  }
                  checked={current.selected}
                  onChange={(e) => e.target.checked?confirmPart(current):update(current.id, { selected:false })}
                />
                参与设计
              </label>
              <button type="button" disabled={busy} onClick={()=>confirmRegion()}>确认材质并参与设计</button><button type="button" disabled={busy} onClick={()=>confirmPart(current,false,true)}>确认材质并保留原样</button></>}
              {!currentLocked&&!materialSplit&&<>
              <button type="button" disabled={busy} onClick={()=>confirmRegion(false)}>锁定并保留原样</button>
              {(current.boundaryWarning||currentNeedsBoundaryCheck)&&<button type="button" disabled={busy} onClick={()=>{setAdvanced(true);setTool('brush-sub');setMessage('在原图上减去不属于本区的部分。');}}>修正边界</button>}
              <button type="button" disabled={busy} onClick={startMaterialSplit}>这里有多种材质</button></>}
              {!currentLocked&&materialSplit&&<div aria-label="选择材质分界" style={{flexBasis:'100%'}}>
                <p>沿可见材料交界拆分。材料由你逐区确认。</p>
                <div className="sp-tools">{insets.map(part=><button type="button" key={part.id} disabled={busy} onFocus={()=>setHover(part.id)} onBlur={()=>setHover('')} onMouseEnter={()=>setHover(part.id)} onMouseLeave={()=>setHover('')} onClick={()=>applyInset(part.id)}>{part.confirmed?'扣除已确认范围 ':'使用内片范围 '}{displayLabel(part)}</button>)}</div>
                <div className="sp-tools">
                  <button type="button" disabled={busy} aria-pressed={tool==='material-inset'} onClick={()=>{setTool('material-inset');setMessage('在当前范围内圈出其中一块材料。');}}>我圈出一块材质</button>
                  <button type="button" disabled={busy} aria-pressed={tool==='split'} onClick={()=>{setTool('split');setMessage('沿真实材料交界画一条贯穿本区的线。');}}>沿交界画线</button>
                  <button type="button" onClick={()=>{setTool('pick');setMaterialSplit(false);setHover('');}}>取消拆分</button>
                </div>
              </div>}
              {currentConflicts.length>0&&<div role="alert" aria-label="当前范围重叠冲突" style={{flexBasis:'100%',border:'1px solid #cd8061',borderRadius:6,padding:10}}><b>请先处理范围重叠</b>{currentConflicts.map(conflict=>{const other=parts.find(p=>p.id===conflict.otherId)!;return <p key={conflict.otherId}>范围 {displayLabel(current)} 与范围 {displayLabel(other)} 重叠 {conflict.area} 像素（{conflict.reason==='protected'?'保护件优先':conflict.reason==='preserve'?'对方保留原样':'材质、位置或设计任务不同'}）。</p>;})}<button type="button" disabled={busy} onClick={()=>resolveCurrentOverlap('subtract')}>从本区减去重叠范围</button><small>仅修改当前范围，其他区域保持；若本区被完全覆盖，请删除重复区或重新圈边界。不同材质不能直接合并。</small></div>}
              {compatibleOverlaps.length>0&&<div aria-label="相容联动范围" style={{flexBasis:'100%'}}>{compatibleOverlaps.map(overlap=>{const other=parts.find(p=>p.id===overlap.otherId)!;return <p key={overlap.otherId}>与范围 {displayLabel(other)} 为相同材质、位置和联动任务。<button type="button" disabled={busy||!!currentConflicts.length} onClick={()=>resolveCurrentOverlap('merge',other.id)}>与范围 {displayLabel(other)} 合为同一联动范围</button></p>;})}</div>}
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  const m = validMap();
                  commit({
                    ...m,
                    parts: m.parts.filter((p) => p.id !== current.id),
                  });
                  setActive('');
                  setMaterialSplit(false);
                  setTool('pick');
                }}
              >
                删除这片
              </button>
            </div>
          )}
          {designRegions.length > 0 && (
            <details aria-label="设计区域列表">
              <summary>设计区域 · {designRegions.length}块，已确认{designRegions.filter(p=>p.confirmed).length}块</summary>
              {designRegions.map((p) => (
                <div
                  key={p.id}
                  className={'sp-row' + (active === p.id ? ' active' : '')}
                >
                  <button type="button" style={regionButtonStyle(p)} aria-pressed={active===p.id} onClick={() => selectRegion(p)}>
                    {displayLabel(p)}. {p.name} · {p.confirmed?'已确认':'待确认'}
                  </button>
                  <span>
                    {regionPositionName(p.surface)}
                  </span>
                  {(p.boundaryWarning||needsBoundaryCheck(p))&&<span>边界待核对</span>}
                  {!p.boundaryWarning&&!needsBoundaryCheck(p)&&<><span>{materialName(p.material)}</span>
                  <label>
                    <input
                      type="checkbox"
                      disabled={
                        busy ||
                        !p.confirmed ||
                        p.kind !== 'surface' ||
                        p.material === 'unknown' ||
                        p.surface === 'unconfirmed'
                      }
                      checked={p.selected}
                      onChange={(e) => e.target.checked?confirmPart(p):update(p.id, { selected:false })}
                    />
                    参与设计
                  </label></>}
                </div>
              ))}
            </details>
          )}
          {lockedRegions.length > 0 && <details aria-label="保护区域列表">
            <summary>保护区域 · {lockedRegions.length}块</summary>
            {lockedRegions.map(part => <div key={part.id} className={'sp-row' + (active === part.id ? ' active' : '')}>
              <button type="button" style={regionButtonStyle(part)} aria-pressed={active === part.id} onClick={() => selectRegion(part)}>
                {displayLabel(part)}. {part.name} · 锁定保留
              </button>
              <span>{part.kind === 'surface' ? '保留原样' : PROTECTED_PART_KINDS[part.kind]}</span>
            </div>)}
          </details>}
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              commit(undefined);
              setActive('');
              setMaterialSplit(false);
              setTool('pick');
            }}
          >
            清除本图全部区域
          </button>
          <p>
            保存的是同一原图的像素选区；换图不套用。保护件始终优先，Logo与鞋带仍由独立选择控制。连续鞋面可整体选择，不为分区新造裁片。选区与生成指令会同时保存，实际图片仍需核对。
          </p>
        </>
      )}
    </details>
  );
}
