import type { DesignNameInput } from './design-naming.ts';
import {expandedDesignTitles} from './design-title-reserve.ts';

// Complete, edited phrases: never append a colour, motif, verb or slogan to
// manufacture uniqueness. These are naming associations, not image analysis.
type Family = { id: string; names: string; hues?: string; match?: RegExp; subject?: RegExp };
const families: readonly Family[] = [
  {id:'blue',hues:'蓝青',names:'沧浪清音|海月浮光|天青烟雨|碧落无声|澄海听澜|烟波寄远|青汀映月|海天初霁|深蓝余韵|水色空濛|云水间|静海长吟|潮声未歇|天光入海|海隅清梦|远帆映碧|蓝调清弦|碧潮凝光|沧溟拾影|云海初明'},
  {id:'green',hues:'绿',names:'薄荷假日|青山入墨|苔痕映月|林泉清韵|雨润青岚|新绿未央|春山如黛|翠影浮岚|风过林梢|青篁听雨|碧野清音|林深见光|远山初醒|苔痕未干|竹影流年|松风入怀|春山可望|碧潭澄影|绿野含烟|青溪照晚'},
  {id:'warm',hues:'橙黄',names:'落日余温|霞染长川|金乌映海|晚照凝金|暖光入岚|金色余晖|落霞成绮|夕照流光|暖日浮烟|熔金暮色|向暖清吟|黄昏序曲|余温尚在|橘霞入梦|日暖芳洲|曦光照野|晴晖满袖|霞光渡影|暮暖云汀|暖照千山'},
  {id:'red',hues:'红',names:'朱砂留印|赤霞映雪|绛云入夜|朱华照影|赤霄流光|绯焰清歌|丹霞凝露|绛色未央|红莲照水|余火未眠|朱弦清韵|赤羽流霞|丹枫寄晚|绯光入梦|朱墨相生|丹青未老|赤霞归海|绛雪初晴'},
  {id:'pink',hues:'粉',names:'绯云轻梦|桃影浮光|绯霞入怀|花信微澜|温柔留白|樱色薄暮|蔷薇暮雨|春水含胭|粉黛流光|桃夭清韵|花影凝露|柔光映雪|绯雾轻吟|花月清晖|春色满襟|桃溪照晚|胭霞未散|粉雪微明'},
  {id:'purple',hues:'紫',names:'紫雾凝光|薄暮清弦|暮云含章|紫陌流光|暮色清韵|烟紫入梦|紫岚照夜|晚风未眠|藤影月华|暮光清浅|紫宸听雨|暮色流萤|紫烟空濛|霞影入夜|暮霭沉香|紫汀晚照'},
  {id:'white',hues:'白',names:'白昼之外|月白清和|素雪初霁|云白藏锋|素影成诗|霜华照野|素日清欢|一纸晴光|初雪未落|霁月无声|云间素影|白露凝光|晴光映雪|素心澄怀|白沙听潮|云帆照月'},
  {id:'black',hues:'黑',names:'墨夜流光|玄夜清吟|长夜微明|墨影藏锋|暗夜回声|夜色留韵|夜雨藏锋|墨海无声|玄月照影|夜幕沉星|墨色微澜|暗处有光|幽光照夜|夜澜清影|寒星入墨|墨汀听雨'},
  {id:'gray',hues:'灰',names:'烟雨空濛|银霜照月|雾色清弦|银光拾影|烟岚凝露|霜影流光|银色回声|寒烟入梦|雾里听潮|雨后微明|银灰清韵|薄雾清晨|烟汀暮色|雾散晴川|银月浮岚|灰羽清音'},
  {id:'earth',hues:'棕',names:'秋山褐影|暖沙听潮|大地回声|赭石清韵|砂岸流金|秋野留痕|褐影凝光|旷野长吟|秋岚入墨|砂汀晚照|麦色清辉|棕影藏锋|秋山未晚|赭霞归山|砂海微澜|旧岸听风'},
  {id:'gold',hues:'金',names:'鎏金清梦|金芒照野|流金片刻|日光留痕|金色回声|金风玉露|鎏光映月|暖金浮岚|熠影凝霜|金霭入暮|流光凝金|金霞照水'},
  {id:'quiet',match:/极简|简约|留白|温柔|柔和|安静|平衡|松弛|低饱和/u,names:'无声的诗|清浅流年|素影含章|静水流深|清和未央|澄怀听雨|微澜入梦|月下疏影|空山静语|静好如初|清音入怀|素简生光|清浅时分|一川宁静|静川映月|轻柔间奏|疏影凝光|静野清晖'},
  {id:'playful',match:/二次元|漫画|像素|多巴胺|童|玩|趣|快乐|活泼/u,names:'星河漫想|流萤入梦|绮梦浮光|花间奇境|彩云知夏|梦游星野|琉光幻境|幻彩清弦|流光碎影|云端幻梦|星芒轻舞|绮色微澜|彩虹余韵|半夏奇想|花光如梦|浮彩轻吟'},
  {id:'bold',match:/朋克|街头|机能|工业|重金属|军旅|暗黑|硬朗|锐|力量|突破|锋芒/u,names:'夜未央|长夜回声|静默边界|风暴之后|玄风藏锋|旷野无声|远夜微明|墨刃凝霜|夜雨铸光|长风照夜|风骨含章|寒光入墨|夜幕低垂|暗潮涌月|风声渐远|长风越野|无声远行|锋影留白'},
  {id:'outdoors',match:/山系|户外|山野|旷野|探索|旅行|远方|自由|无界|漫游/u,names:'山外|山海长吟|远山含章|山野无边|长风入岫|青野寻光|旷野清音|山川寄远|山海之间|云岫清晖|山月同辉|远野归风|林泉听雨|踏风而行|云帆济海|青山怀远|此行有风|清野余韵'},
  {id:'retro',match:/复古|做旧|patina|texture|grain|肌理|斑驳|旧色/u,names:'旧梦浮光|旧影长吟|旧梦回温|流年含章|斑驳余韵|故园清音|岁月留痕|时光沉香|旧雨重逢|霜华留印|暮影流年|古渡烟雨|尘光入梦|留声旧韵|烟雨旧年|时光留白'},
  {id:'light',match:/幻彩|镭射|金属|星光|发光|luminous|metallic|光泽|冷光|霓虹|赛博|千禧/u,names:'琉光清梦|折光流年|微光漫游|光影清弦|夜光浮岚|流光清韵|冷辉照夜|幻色凝霜|微光未眠|光隙藏星|琉霞映雪|彩光入梦|浮光寄远|异色流萤|霓光清影|冷光微澜'},
  {id:'ink',match:/泼墨|水墨|国风|书法|笔势|brush|gesture|宽笔触/u,names:'一笔风起|墨色留声|落笔之间|墨里藏风|笔下青岚|墨河听雨|墨色未干|留墨三分|笔锋之外|墨迹如歌|墨海浮光|纸上来风|水墨清晖|墨韵含章|淡墨山川|泼墨星河'},
  {id:'layer',match:/collage|panel|module|拼贴|拼色|模块|错位/u,names:'叠影流光|异色相逢|错落清韵|千重映月|疏密成诗|山影重重|交映微澜|层云含章|双影听风|叠色清弦|异彩同辉|多面映光'},
  {id:'flow',match:/gradient|glaze|transparent|渐变|叠色|流动/u,names:'浮色入梦|流霞映雪|浅光入暮|雾色渐深|水色微茫|浮色清韵|天色渐晚|交融清影|流动的光|光色澄怀|流影映月|微光过境'},
  {id:'contrast',match:/撞色|对比|冷暖|contrast|中性底与综合色/u,names:'冷暖清弦|光暗相生|半晴半雨|昼夜同辉|光暗相逢|明暗清韵|明暗之间|昼夜之间|晴雨交界|冷辉映暖|昼夜协奏|双影凝光'},
  {id:'horse',subject:/^(?:小马|骏马|马|斑马)$/u,names:'逐风而行|骏影长风|白驹清梦|驰风映月|逐日长歌|不羁的风|驰骋星野|纵马远行|疾风清韵|飞骏踏云|旷野驰行|骏影藏锋'},
  {id:'sheep',subject:/羊/u,names:'牧野清歌|牧歌清韵|云羊映雪|牧野余晖|晴日牧歌|山坡微风|云絮成群|远野回声|风过草原|春野未央|羊影轻吟|悠悠牧歌'},
  {id:'jellyfish',subject:/水母/u,names:'浮游清梦|透明流光|水母幽光|海月浮影|浮游入夜|水母的梦|深海浮光|幽蓝浮游|伞影流光|浮游清韵|伞影轻摇|流光浮海'},
  {id:'crane',subject:/纸鹤/u,names:'纸翼清梦|纸鹤映月|纸翼乘风|千纸心愿|纸影归云|一纸远方|折翼流光|纸鹤清音|心愿有翼|鹤影轻吟|云翼寄远|纸翼轻飞'},
  {id:'butterfly',subject:/蝴蝶|蝶/u,names:'蝶影流光|蝶梦清浅|蝶舞晴光|轻蝶映月|蝶梦未醒|蝶影入岚|翩然清梦|蝶影浮岚|蝶羽听风|羽翼之间|风里有蝶|破茧流光'},
  {id:'waves',subject:/波浪|海浪|水波/u,names:'浪涌清音|听浪月明|沧浪入梦|浪涌之间|海浪低吟|乘浪而来|潮来潮往|浪影凝光|潮汐清弦|水波轻响|逐浪长歌|一浪有声'},
  {id:'flower',subject:/花|蒲公英|种子|芽/u,names:'花影入梦|花开有时|花期未晚|花月清和|花间清音|春日花信|花开半夏|落英浮光|疏花映月|花影凝香|微风花事|春花照影'},
  {id:'cat',subject:/猫/u,names:'猫影听风|猫步浮光|灵猫映月|猫影清梦|猫眠花间|轻轻猫步|猫语微澜|猫眼星辉'},
  {id:'dinosaur',subject:/恐龙|霸王龙|迅猛龙/u,names:'远古清梦|龙影流光|远古回声|龙影藏锋|龙行星野|古龙清吟|远古微明|龙影入岚'},
  {id:'everyday',names:'未央|初见|间奏|余白|微澜|停云|向晚|清和|浮光|初晴|知夏|入微|望远|留韵|听澜|清晏|澄怀|含章|疏影|流萤|云水间|月华沉|风入岚|星垂野|烟雨迟|清光渡|落照深|晚风吟|雪初霁|云归处|潮生时|青岚序|霜华引|晚潮生|清影渡|山月白|空山语|照晚晴|烟波阔|玉露清|澄江月|静水流深|山海无声|浮光入墨|云深听雨|松风入梦|素影成诗|清风过远山|山色入帘青|月色照归舟'},
];

const hues: readonly [RegExp,string][] = [
  [/黑|炭黑|墨黑|black/iu,'黑'],[/灰|银|gray|grey|silver/iu,'灰'],[/白|象牙|奶油|white|ivory|cream/iu,'白'],
  [/蓝|靛|blue|indigo/iu,'蓝'],[/青|cyan|teal/iu,'青'],[/紫|purple|violet|lavender/iu,'紫'],
  [/红|red|burgundy/iu,'红'],[/橙|橘|orange|coral/iu,'橙'],[/粉|pink|rose/iu,'粉'],
  [/绿|green|olive|mint/iu,'绿'],[/金|铜|gold|copper/iu,'金'],[/黄|yellow/iu,'黄'],[/棕|褐|咖啡|卡其|沙色|米色|brown|khaki|beige|sand/iu,'棕'],
];
function hexHue(value: string) {
  if(!/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/iu.test(value)) return '';
  const hex=value.length===4?[...value.slice(1)].map(c=>c+c).join(''):value.slice(1);
  const [r,g,b]=[0,2,4].map(i=>parseInt(hex.slice(i,i+2),16)/255);
  const max=Math.max(r,g,b),min=Math.min(r,g,b),delta=max-min;
  if(delta<.08)return max<.22?'黑':max>.88?'白':'灰';
  let hue=(max===r?(g-b)/delta:max===g?(b-r)/delta+2:(r-g)/delta+4)*60;hue=(hue+360)%360;
  return hue<15||hue>=345?(max>.8&&min>.4?'粉':'红'):hue<45?(max<.66?'棕':'橙'):hue<70?'黄':hue<165?'绿':hue<195?'青':hue<265?'蓝':'紫';
}
const keyCache=new Map<string,string>();
const key = (value:string) => {let k=keyCache.get(value);if(k===undefined){k=value.normalize('NFKC').toLocaleLowerCase('en-US').replace(/[\p{White_Space}\p{P}\p{S}\p{Z}\p{C}]/gu,'');keyCache.set(value,k);}return k;};
const hash = (value:string) => [...value].reduce((n,c)=>Math.imul(n^c.charCodeAt(0),16777619)>>>0,2166136261);
const colourTemplate = (value:string) => key(value).replace(/蓝调|紫调|粉调|灰调|红调|金调|蓝色|紫色|粉色|灰色|白色|黑色|红色|金色|橘色|赤色|银色|素色|雾色/gu,'色');
function tooClose(a:string,b:string) {
  if(a===b||colourTemplate(a)===colourTemplate(b))return true;
  if(a.length!==b.length||a.length<4)return false;
  return [...a].filter((c,i)=>c!==b[i]).length<=1;
}
function validTitle(name:string) {return /^[\p{Script=Han}]{2,8}$/u.test(name)&&!/(?:构图|色块|裁片|工艺|结构|主辅|层级|渐变)/u.test(name);}

export function designTitleCandidates(input:DesignNameInput): {name:string;family:string;score:number}[] {
  const sources=[input.mainColor,...(input.paletteColors||[])].filter((v):v is string=>Boolean(v));
  const colours=new Set((sources.length?sources:[input.colorName||'']).flatMap(v=>{
    if(hexHue(v))return [hexHue(v)];
    const label=v.replace(/青绿|碧绿|薄荷/gu,'绿').replace(/玫红/gu,'红');
    return hues.filter(([pattern])=>pattern.test(label)).map(([,hue])=>hue);
  }));
  const chromatic=[...colours].some(c=>!'黑白灰'.includes(c));
  const subjects=(input.motifs||[]).map(v=>v.replace(/^(?:(?:原创|简单|小型|卡通|像素))+/u,'')).filter(v=>!/不要|禁止|参考|或|例如|无图案|没有|不画|未执行/u.test(v));
  const mood=[input.style,input.positiveTheme,input.visualForm,input.colorRelation].filter(Boolean).join(' ');
  const candidates: {name:string;family:string;score:number}[]=[];
  for(const family of families) {
    if(family.subject&&!subjects.some(v=>family.subject!.test(v)))continue;
    if(family.hues&&![...colours].some(c=>family.hues!.includes(c)))continue;
    if(family.match&&!family.match.test(mood))continue;
    const score=family.subject?34:family.match?(family.id==='bold'?30:24):family.hues?(chromatic&&![...family.hues].some(c=>!'黑白灰'.includes(c))?12:28):14;
    for(const name of family.names.split('|')) if(validTitle(name))candidates.push({name,family:family.id,score:score+(name.length===2?9:0)});
  }
  // Open subjects need no dictionary entry. Only complete noun phrases with a
  // real concise subject are considered; never add a new animal or scene.
  for(const subject of subjects.filter(v=>/^[\p{Script=Han}]{1,4}$/u.test(v)&&!families.some(f=>f.subject?.test(v)))) {
    for(const name of [subject,`${subject}清影`,`${subject}流光`,`${subject}入梦`])
      if(validTitle(name))candidates.push({name,family:'open-subject',score:30});
  }
  return [...new Map([...expandedDesignTitles,...candidates].map(c=>[c.name,c])).values()];
}

/** Display-only selection: complete phrases first, exact duplicates never.
 * Exhaustion leaves an editable blank instead of blocking paid image work. */
export function selectDesignTitle(input:DesignNameInput,used:ReadonlySet<string>,salt:number) {
  const exact=new Set([...used].map(key).filter(Boolean)),recent=[...exact].slice(-80);
  const available=designTitleCandidates(input).filter(c=>!exact.has(key(c.name)));
  const core=available.filter(c=>!['poetic-scene','poetic-cadence'].includes(c.family));
  const reserve=available.filter(c=>['poetic-scene','poetic-cadence'].includes(c.family));
  const seed=[salt,input.displaySeed||'',input.mainColor||'',input.style||'',input.visualForm||''].join(':');
  // Sample the poetic reserve across its full range; semantic and edited
  // phrases remain eligible. Avoid ranking thousands of names against 80 priors.
  const gcd=(a:number,b:number):number=>b?gcd(b,a%b):a;
  let step=reserve.length?hash(seed+':step')%reserve.length||1:1;
  while(reserve.length&&gcd(step,reserve.length)!==1)step++;
  const start=reserve.length?hash(seed+':start')%reserve.length:0;
  const candidates=[...core,...Array.from({length:Math.min(384,reserve.length)},(_,i)=>reserve[(start+i*step)%reserve.length])];
  const ranked=candidates.map(c=>{
    const n=key(c.name);
    const repetition=recent.reduce((sum,prior,i)=>sum+(1+i/recent.length)*
      ((prior.slice(-2)===n.slice(-2)?70:0)+(prior.slice(0,2)===n.slice(0,2)?35:0)+(tooClose(n,prior)?90:0)),0);
    const sameLength=recent.slice(-8).filter(prior=>prior.length===n.length).length*2;
    // An unbounded weighted draw lets the larger reserve actually be selected;
    // a small bounded jitter kept returning the highest-scored old short names.
    const unit=(hash(c.name+':'+seed)+1)/4294967297;
    const variety=-Math.log(-Math.log(unit))*9;
    return {...c,rank:c.score-repetition-sameLength+variety};
  }).sort((a,b)=>b.rank-a.rank||a.name.localeCompare(b.name,'zh-CN'));
  // A different complete phrase is always preferable to a recoloured template.
  const selected=ranked.find(c=>!recent.some(prior=>tooClose(key(c.name),prior)));
  if(selected)return selected.name;
  // A sampled window being blocked is not exhaustion of the full reserve.
  const fallback=available.filter(c=>!recent.some(prior=>tooClose(key(c.name),prior)));
  return fallback.length?fallback[hash(seed+':fallback')%fallback.length].name:'';
}
