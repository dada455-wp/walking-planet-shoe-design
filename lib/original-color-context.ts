import { paletteFingerprint } from './color-dna.ts';
/** Low-resolution color evidence, never material or protected-part segmentation. */
export type OriginalColorAccent = { hex: string; hue: number; location: 'lower-band'; evidence: 'coarse-sample' };

export function sampleOriginalAccents(pixels: ArrayLike<number>, width: number, bounds: {minX:number;maxX:number;minY:number;maxY:number}): OriginalColorAccent[] {
  const bins = new Map<number,{count:number;r:number;g:number;b:number}>();
  const top = Math.floor(bounds.minY + (bounds.maxY - bounds.minY) * .82);
  for(let y=top;y<=bounds.maxY;y++) for(let x=bounds.minX;x<=bounds.maxX;x++) {
    const i=(y*width+x)*4,r=pixels[i],g=pixels[i+1],b=pixels[i+2];
    const hi=Math.max(r,g,b),lo=Math.min(r,g,b),d=hi-lo;
    if(pixels[i+3]<128 || hi<55 || d<55 || d/Math.max(hi,1)<.35) continue;
    const raw=hi===r?(g-b)/d:hi===g?(b-r)/d+2:(r-g)/d+4;
    const hue=(raw*60+360)%360,bin=Math.floor(hue/30),old=bins.get(bin)||{count:0,r:0,g:0,b:0};
    bins.set(bin,{count:old.count+1,r:old.r+r,g:old.g+g,b:old.b+b});
  }
  return [...bins.entries()].filter(([,v])=>v.count>=3).sort((a,b)=>b[1].count-a[1].count).slice(0,2).map(([bin,v])=>{
    const hex='#'+[v.r,v.g,v.b].map(n=>Math.round(n/v.count).toString(16).padStart(2,'0')).join('').toUpperCase();
    const hue=paletteFingerprint({structuredColors:[{name:'原图底缘候选',role:'accent',hex,percent:100}]}).swatches[0]?.hue ?? bin*30+15;
    return {hex,hue,location:'lower-band',evidence:'coarse-sample'};
  });
}

/** A small preference for an intentional hue relationship or a neutral buffer;
 * it never excludes a palette or overrides the designer's explicit colors. */
export function originalAccentAffinity(accents: readonly OriginalColorAccent[] = [], swatches: readonly {hue:number;chroma:number;share:number}[] = []): number {
  if(!accents.length || !swatches.length) return 0;
  const chromatic=swatches.filter(s=>s.chroma>=.055 && s.share>=.04);
  const neutral=swatches.filter(s=>s.chroma<.055).reduce((n,s)=>n+s.share,0);
  return accents.reduce((sum,accent)=>sum+Math.max(neutral>=.65?.7:0,...chromatic.map(s=>{
    const distance=Math.abs(s.hue-accent.hue),gap=Math.min(distance,360-distance);
    return gap<=45?1:gap>=145?.8:gap>=100&&gap<=130?.6:0;
  })),0)/accents.length;
}

export function originalColorContext(accents: readonly OriginalColorAccent[] = []): string {
  const sample=accents.length?`底缘粗采样${accents.map(a=>a.hex).join('/')}须按原图确认部件；`:'';
  return `原留色关系：${sample}外底、原装饰绳与滚边的保留色计入整鞋色彩重量，新增色以面积、明暗、呼应或对比协调；留白为低信息区，不限白色。`;
}
