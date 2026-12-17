import type {ColorDna,ShoeBaseTone} from './color-dna';

// Explicit planning swatches, not measurements of the uploaded shoe. Rotating
// harmony recipes expands combinations without inventing a second spatial plan.
const swatches=[
 ['朱红','#CC493D'],['柿橙','#E58A43'],['杏黄','#E8BC61'],['苔绿','#6C814F'],
 ['森林绿','#26695B'],['绿松石','#35AFA4'],['湖蓝','#3E95C4'],['钴蓝','#3753B2'],
 ['鸢尾紫','#7A62B5'],['玫紫','#B56097'],['珊瑚粉','#DA878F'],['酒红','#853B51'],
 ['陶土','#AA6750'],['橄榄灰','#858969'],['薄荷','#A1CEBE'],['雾蓝','#A0BACB'],
 ['淡紫','#C1ADD5'],['蜜桃','#E8B5A7'],['沙色','#D5C39B'],['焦糖','#A87950'],
] as const;
const neutrals=[['墨黑','#252A2E'],['暖白','#F0E9DC'],['石灰','#AFB1AA']] as const;
export function colorExplorationSeeds(count:number,base:ShoeBaseTone,randomIndex:(n:number)=>number):ColorDna[]{
 const at=(n:number)=>Math.max(0,Math.min(n-1,Math.floor(randomIndex(n))||0));
 return Array.from({length:count},()=>{
  const start=at(swatches.length),recipe=at(4),offset=recipe===0?1:recipe===1?6:recipe===2?10:3;
  const main=swatches[start],support=swatches[(start+offset)%swatches.length];
  const accent=recipe===3?swatches[(start+13)%swatches.length]:neutrals[at(neutrals.length)];
  const mainShare=[48,56,64][at(3)],supportShare=recipe===2?28:24;
  const structuredColors=[{role:'主色',name:main[0],hex:main[1],percent:mainShare},{role:'辅色',name:support[0],hex:support[1],percent:supportShare},{role:'强调色',name:accent[0],hex:accent[1],percent:100-mainShare-supportShare}];
  return {name:`色彩探索·${main[0]}与${support[0]}`,base:base==='black'?'black':'white',colors:structuredColors.map(c=>c.name).join('＋'),structuredColors,
   ratio:structuredColors.map(c=>`${c.name} ${c.percent}%`).join(' / '),placement:'面积与位置由当前执行层决定',finish:'沿用本稿已选工艺',styleAffinity:[],
   sourceKind:'curated',sourceKey:`exploration:${structuredColors.map(c=>c.hex+':'+c.percent).join('|')}`,sourceLabel:'色彩关系探索'};
 });
}
