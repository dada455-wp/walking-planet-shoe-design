import type { ColorDna } from './color-dna';
import type { DesignHypothesis } from './design-hypothesis';
import { LOGO_KINDS, LOGO_LOCATIONS, SHOE_LOGO_CATALOG, type LogoKind, type LogoLocation } from './shoe-logo-catalog.ts';

export type OriginalLogoMark = {
 id:string; kind:LogoKind; location:LogoLocation; material:'non-metal'|'metal'|'unknown'; editable:boolean;
 box:{x:number;y:number;width:number;height:number};
};
export type OriginalLogoPlan = {version:1;sourceHash:string;brandId:string;marks:OriginalLogoMark[]};
export const LOGO_MARK_LIMIT=12;
export function logoMarkCanEdit(mark:Pick<OriginalLogoMark,'location'|'material'|'kind'>) {
 return mark.material==='non-metal' && mark.kind!=='technology' && LOGO_LOCATIONS.some(p=>p.id===mark.location&&p.editable);
}
/** User observations on one original image; never inferred brand coordinates. */
export function parseOriginalLogoPlan(value:unknown):OriginalLogoPlan|undefined {
 if(!value||typeof value!=='object'||Array.isArray(value))return;
 const p=value as OriginalLogoPlan;
 if(p.version!==1||typeof p.sourceHash!=='string'||!(/^[0-9a-f]{64}$/u.test(p.sourceHash))||typeof p.brandId!=='string'||!(p.brandId==='unknown'||SHOE_LOGO_CATALOG.some(b=>b.id===p.brandId))||!Array.isArray(p.marks)||p.marks.length>LOGO_MARK_LIMIT)return;
 const ids=new Set<string>();
 for(const m of p.marks) {
  if(!m||typeof m!=='object'||typeof m.id!=='string'||!(/^[a-zA-Z0-9-]{1,64}$/u.test(m.id))||ids.has(m.id)||!LOGO_KINDS.some(k=>k.id===m.kind)||!LOGO_LOCATIONS.some(l=>l.id===m.location)||!['non-metal','metal','unknown'].includes(m.material)||typeof m.editable!=='boolean'||!m.box)return;
  const b=m.box;
  if(![b.x,b.y,b.width,b.height].every(n=>typeof n==='number'&&Number.isFinite(n))||b.x<0||b.y<0||b.width<.005||b.height<.005||b.x+b.width>1.000001||b.y+b.height>1.000001||m.editable&&!logoMarkCanEdit(m))return;
  ids.add(m.id);
 }
 // Reconstruct only the documented fields; no hidden/free-form prompt text.
 return {version:1,sourceHash:p.sourceHash,brandId:p.brandId,marks:p.marks.map(m=>({id:m.id,kind:m.kind,location:m.location,material:m.material,editable:m.editable,box:{x:m.box.x,y:m.box.y,width:m.box.width,height:m.box.height}}))};
}
export function assertLogoPlanSource(value:unknown,sourceHash:string|undefined):OriginalLogoPlan|undefined {
 if(value===undefined||value===null)return;
 const plan=parseOriginalLogoPlan(value);
 if(!plan)throw Error('原鞋 LOGO 标注格式无法确认，请重新圈选或清除本次标注；尚未调用生图。');
 if(plan.sourceHash!==sourceHash)throw Error('LOGO 标注不属于这张左外侧原鞋照片，请重新圈选；尚未调用生图。');
 return plan;
}
export function parseLogoDesignPalette(value: unknown): string[] {
 if (!Array.isArray(value)) return [];
 return [...new Set(value.filter((color): color is string =>
  typeof color === 'string' && /^(?:[\p{L}\p{N} ]{1,28}|#[0-9a-f]{6})$/iu.test(color)))].slice(0, 8);
}

export function logoPlanRequestFields(draft: {
 originalLogoPlan?: OriginalLogoPlan;
 targetOriginalHash?: string;
 clientBuild?: string;
 paletteContract?: ColorDna;
 designHypothesis?: DesignHypothesis;
}): Record<string,string> {
 const plan = assertLogoPlanSource(draft.originalLogoPlan,draft.targetOriginalHash);
 if (!plan?.marks.length) return {};
 const fields: Record<string,string> = { originalLogoPlan: JSON.stringify(plan), targetOriginalHash: plan.sourceHash };
 if (Number((draft.clientBuild || '').replace('V4.', '')) < 110 || !plan.marks.some(mark => mark.editable)) return fields;
 const colors = draft.paletteContract?.colors.split(/[＋+、，,]/u).map(color => color.trim()) || [];
 const palette = parseLogoDesignPalette(colors.filter(color => !/^原/u.test(color)));
 fields.logoDesignPalette = JSON.stringify(palette.length ? palette : parseLogoDesignPalette(colors));
 const design = draft.designHypothesis;
 const hasSideWordmark = plan.marks.some(mark => mark.editable && mark.kind === 'wordmark' && ['side', 'heel'].includes(mark.location));
 if (hasSideWordmark && design?.panelAccent?.kind === 'graphic'
  && !design.intentContract?.raw.trim()) fields.logoCartoonEligible = 'true';
 return fields;
}

/** Appended to the existing single Logo boundary only for manually annotated masters. */
export function originalLogoSelectionPrompt(plan:OriginalLogoPlan|undefined,authorized:boolean, designSeed?:string, design?: { palette: string[]; cartoon: boolean; letterFinishes?: boolean; selectedSurfaces?: readonly string[] }) {
 if(!plan?.marks.length)return '';
 const brand=SHOE_LOGO_CATALOG.find(b=>b.id===plan.brandId)?.name || '未指定品牌';
 const effectIndex = designSeed === undefined ? -1 : Array.from(designSeed).reduce((hash, character) => Math.imul(hash, 31) + character.charCodeAt(0) | 0, 0) >>> 0;
 const effects = ['可辨的实色改色','字形内部可辨的渐变','可辨的哑光或珠光表面变化'];
 const sideIndex = plan.marks.findIndex(mark => mark.editable && mark.kind === 'wordmark' && ['side','heel'].includes(mark.location));
 const palette = design?.palette || [];
 const firstColor = palette.length ? palette[effectIndex % palette.length] : undefined;
 const secondColor = palette.length > 1 ? palette[(effectIndex + 1) % palette.length] : undefined;
 const gradient = Boolean(secondColor && effectIndex % 2 === 0);
 const items = plan.marks.map((mark, index) => {
  const box = mark.box;
  const coords = [box.x, box.y, box.width, box.height].map(value => (value * 100).toFixed(1)).join(',');
  let action = '完整原样';
  if (authorized && mark.editable) {
   if (design) {
    const side = index === sideIndex || sideIndex < 0;
    const color = firstColor || '本稿已用且与局部底色形成明显反差的一色';
    action = side && gradient
     ? `整排字标从鞋头侧的${color}连续过渡到后跟侧的${secondColor}`
     : `整枚用${color}统一改色${side ? '' : '，呼应侧面主标'}`;
    if (design.letterFinishes) {
     if (mark.kind === 'outline-mark') {
      action = gradient
       ? `只在原有轮廓笔画内沿标识长轴从${color}渐变至${secondColor}`
       : `只在原有轮廓笔画内用${color}改色`;
      const regionIds = mark.location === 'side' ? ['forefoot', 'midfoot', 'quarter'] : mark.location === 'side-badge' ? [] : [mark.location];
      const hasInteriorScope = regionIds.some(id => design.selectedSurfaces?.includes(id));
      action += '，保留斜纹纹理和原线宽';
      if (hasInteriorScope && (effectIndex + index) % 2 === 0) {
       action += `。轮廓内部已选且材质相容的鞋面用${secondColor || '本稿色组中对比清楚的另一明暗层次'}形成色面，与原轮廓保持反差；开放网面仅按许可局部低覆盖落色，保留网孔纹理`;
      } else {
       action += '，内部留空作为本稿对照';
      }
     } else if (['wordmark', 'monogram', 'combined'].includes(mark.kind)) {
      const variant = (effectIndex + index) % 5;
      const orderedColors = palette.map((_, offset) => palette[(effectIndex + offset) % palette.length]);
      if (secondColor && variant === 4) {
       action = `逐字填色：按原图阅读顺序，每个英文字符分别依序使用${orderedColors.join('、')}，色种不足时循环，单个字符内用一色`;
      } else if (secondColor && (variant === 0 || variant === 2)) {
       action = `沿原字标阅读方向，从首字的${color}到末字的${secondColor}做一次整排连续渐变`;
      } else {
       action = `把原标每个英文字符的原有笔画统一填成${color}`;
      }
      action += '。完整保留原字符、字序、字距与字内空腔，颜色只落在现有笔画内';
     }
    }
    action += '，本枚必须有可见变化。明确指定优先。底色冲突时在本稿色组内换成对比更强的色';
   } else {
    action = effectIndex < 0 ? '可按本稿独立Logo动作处理原标外观'
      : `本枚必须有可见变化，随本稿配色优先采用${effects[(effectIndex+index)%effects.length]}。指定效果优先，工艺不相容时用可辨改色`;
   }
  }
  const material = mark.material === 'non-metal' ? '已确认非金属' : mark.material === 'metal' ? '金属' : '材质未确认';
  return `${index+1}:${LOGO_KINDS.find(kind=>kind.id===mark.kind)!.label}/${LOGO_LOCATIONS.find(location=>location.id===mark.location)!.label}/${material};框xywh%=(${coords});${action}`;
 });
 const cartoon = design?.cartoon && sideIndex >= 0
  ? `若原图第${sideIndex+1}项确为侧面长字标，将本稿已安排的原创非像素图形与该字标组成一个画面。按图层既定主体，在已选相容实体面顺鞋面曲率和覆件转折调整姿态，借真实边界局部显露。与字标共用色组和动势，保留字母完整，图形不压字。不另增角色或图层。`
  : '';
 return `\nLOGO_TARGETS_V1：用户在ORIGINAL_LEFT_OUTER人工标注的查找范围（原图左上为0,0），不是检测结果或绘画遮罩。品牌提示=${brand}，仍以照片为准，不增加照片没有的标识。${items.join('；')}。原标本体按框内真实标识轮廓处理，不给整个矩形上色、不画框线编号；清单外每项原标原样。原字形、笔画、负形与起伏仍服从原标合同；此坐标仅用于本张原鞋，不能镜像给另一面。${cartoon}`;
}
