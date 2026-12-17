/** Broad search prompts only. These boxes are never selections, material facts or protection permissions. */
export type MacroBox={x0:number;y0:number;x1:number;y1:number};
export type MacroQuery={id:string;hint:string;surfaceHint:'toe'|'forefoot'|'midfoot'|'quarter'|'heel'|'sidewall';box:MacroBox;points:{x:number;y:number;add:boolean}[]};
export type MacroShoeGuide={bounds:MacroBox;orientation:'toe-left'|'toe-right';queries:MacroQuery[];groundSamples:{x:number;y:number;add:boolean}[];groundWarningSamples:{x:number;y:number;add:boolean}[];foregroundFraction:number};

const median=(values:number[])=>values.sort((a,b)=>a-b)[Math.floor(values.length/2)];
const clamp=(n:number)=>Math.max(0,Math.min(.999999,n));

/** Use the observed largest non-background silhouette to place loose search windows; no fixed image coordinates. */
export function buildMacroShoeGuide(rgba:ArrayLike<number>,width:number,height:number):MacroShoeGuide|undefined{
 if(width<16||height<16||rgba.length!==width*height*4)return;
 const gw=Math.min(160,width),gh=Math.max(16,Math.round(height*gw/width));
 const index=(x:number,y:number)=>(Math.min(height-1,Math.floor(y/gh*height))*width+Math.min(width-1,Math.floor(x/gw*width)))*4;
 const border:number[][]=[[],[],[]];
 for(const [x,y]of [[0,0],[gw-1,0],[0,gh-1],[gw-1,gh-1],[gw/2,0],[gw/2,gh-1]]){const i=index(x,y);if(rgba[i+3]>32)for(let c=0;c<3;c++)border[c].push(rgba[i+c]);}
 const transparentBackground=border[0].length<3;
 const bg=border.map(values=>values.length?median(values):255),bits=new Uint8Array(gw*gh);
 for(let y=0;y<gh;y++)for(let x=0;x<gw;x++){
  const i=index(x,y),alpha=rgba[i+3];
  if(alpha<32)continue;
  const distance=Math.max(Math.abs(rgba[i]-bg[0]),Math.abs(rgba[i+1]-bg[1]),Math.abs(rgba[i+2]-bg[2]));
  bits[y*gw+x]=transparentBackground||distance>=14?1:0;
 }
 // A one-cell close connects thin shoe outlines, not disconnected photographs or text.
 const dilated=new Uint8Array(bits.length),closed=new Uint8Array(bits.length);
 for(let y=1;y<gh-1;y++)for(let x=1;x<gw-1;x++){let any=0;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)any|=bits[(y+dy)*gw+x+dx];dilated[y*gw+x]=any;}
 for(let y=2;y<gh-2;y++)for(let x=2;x<gw-2;x++){let all=1;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)all&=dilated[(y+dy)*gw+x+dx];closed[y*gw+x]=all;}
 const seen=new Uint8Array(bits.length);let largest:number[]=[];
 for(let start=0;start<closed.length;start++)if(closed[start]&&!seen[start]){
  const queue=[start];seen[start]=1;
  for(let at=0;at<queue.length;at++){const p=queue[at],x=p%gw,y=Math.floor(p/gw);for(const [dx,dy]of [[-1,0],[1,0],[0,-1],[0,1]]){const nx=x+dx,ny=y+dy,n=ny*gw+nx;if(nx>=0&&ny>=0&&nx<gw&&ny<gh&&closed[n]&&!seen[n]){seen[n]=1;queue.push(n);}}}
  if(queue.length>largest.length)largest=queue;
 }
 if(largest.length<bits.length*.025)return;
 const shape=new Uint8Array(bits.length);for(const p of largest)shape[p]=1;
 let x0=gw,y0=gh,x1=0,y1=0;for(const p of largest){const x=p%gw,y=Math.floor(p/gw);x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x+1);y1=Math.max(y1,y+1);}
 if(x1-x0<gw*.35||y1-y0<gh*.18||largest.length>bits.length*.9)return;
 // Interior bright leather and perforations remain part of the search silhouette only.
 const exterior=new Uint8Array(bits.length),queue:number[]=[];
 for(let x=0;x<gw;x++){queue.push(x,(gh-1)*gw+x);exterior[x]=exterior[(gh-1)*gw+x]=1;}
 for(let y=1;y<gh-1;y++){queue.push(y*gw,y*gw+gw-1);exterior[y*gw]=exterior[y*gw+gw-1]=1;}
 for(let at=0;at<queue.length;at++){const p=queue[at],x=p%gw,y=Math.floor(p/gw);for(const [dx,dy]of [[-1,0],[1,0],[0,-1],[0,1]]){const nx=x+dx,ny=y+dy,n=ny*gw+nx;if(nx>=0&&ny>=0&&nx<gw&&ny<gh&&!shape[n]&&!exterior[n]){exterior[n]=1;queue.push(n);}}}
 for(let p=0;p<shape.length;p++)if(!exterior[p])shape[p]=1;
 const topAt=(fraction:number)=>{const x=Math.min(x1-1,Math.max(x0,Math.round(x0+fraction*(x1-x0))));for(let y=y0;y<y1;y++)if(shape[y*gw+x])return y;return y1;};
 const leftTop=median([.12,.2,.28].map(topAt)),rightTop=median([.72,.8,.88].map(topAt));
 const orientation=leftTop>=rightTop?'toe-left':'toe-right';
 const bounds={x0:x0/gw,y0:y0/gh,x1:x1/gw,y1:y1/gh},bw=bounds.x1-bounds.x0,bh=bounds.y1-bounds.y0;
 const locate=(u:number,v:number)=>({x:clamp(bounds.x0+(orientation==='toe-left'?u:1-u)*bw),y:clamp(bounds.y0+v*bh)});
 type Seed={id:string;hint:string;surfaceHint:MacroQuery['surfaceHint'];box:number[];points:number[][]};
 // These overlapping windows only ask where a broad component may be. Returned masks decide the shape/count.
 const seeds:Seed[]=[
  {id:'front-upper',hint:'前段完整鞋面候选',surfaceHint:'forefoot',box:[.01,.29,.4,.71],points:[[.12,.53],[.24,.47],[.32,.52]]},
  {id:'main-upper',hint:'中部完整鞋面候选',surfaceHint:'midfoot',box:[.29,.12,.8,.71],points:[[.43,.43],[.55,.44],[.67,.50]]},
  {id:'front-overlay',hint:'前段独立覆片候选',surfaceHint:'forefoot',box:[.15,.50,.43,.74],points:[[.245,.60],[.31,.64]]},
  {id:'toe-overlay',hint:'鞋头独立覆片候选',surfaceHint:'toe',box:[.005,.54,.245,.77],points:[[.075,.63],[.16,.68]]},
  {id:'rear-overlay',hint:'后段独立覆片候选',surfaceHint:'heel',box:[.735,.20,.97,.65],points:[[.86,.42],[.80,.54]]},
  {id:'rear-sidewall',hint:'后段侧墙候选',surfaceHint:'sidewall',box:[.63,.71,.999,.98],points:[[.76,.85],[.89,.81],[.97,.82]]},
  {id:'side-inset',hint:'底侧独立嵌片候选',surfaceHint:'sidewall',box:[.40,.61,.70,.85],points:[[.53,.72],[.60,.70]]},
  {id:'broad-sidewall',hint:'底侧完整宽面候选',surfaceHint:'sidewall',box:[.001,.43,.999,.97],points:[[.16,.74],[.49,.79],[.86,.68]]},
 ];
 const queries=seeds.flatMap(seed=>{
  const a=locate(seed.box[0],seed.box[1]),b=locate(seed.box[2],seed.box[3]);
  const points=seed.points.map(([u,v])=>locate(u,v)).filter(p=>shape[Math.min(gh-1,Math.floor(p.y*gh))*gw+Math.min(gw-1,Math.floor(p.x*gw))]);
  if(points.length<2)return [];
  return [{id:seed.id,hint:seed.hint,surfaceHint:seed.surfaceHint,box:{x0:Math.min(a.x,b.x),y0:a.y,x1:Math.max(a.x,b.x),y1:b.y},points:points.map(p=>({...p,add:true}))}];
 });
 // Use the strongest visible bottom edge, rather than the bottom of a soft shadow.
 // These samples only flag a mixed candidate for review, never authorize a sole.
 const groundEdgeSamples=(fractions:number[])=>fractions.flatMap(u=>{
  const p=locate(u,.99),gx=Math.min(gw-1,Math.floor(p.x*gw));
  let bottom=y1-1;
  while(bottom>=y0&&!shape[bottom*gw+gx])bottom--;
  if(bottom<y0)return [];
  const x=Math.min(width-1,Math.floor(p.x*width));
  const from=Math.min(height-3,Math.ceil((bottom+1)/gh*height));
  const to=Math.max(2,Math.floor(from-bh*height*.12));
  let edge=from,strength=0;
  for(let y=from;y>=to;y--){
   const above=((y-2)*width+x)*4,below=((y+2)*width+x)*4;
   const difference=Math.max(...[0,1,2,3].map(c=>Math.abs(rgba[above+c]-rgba[below+c])));
   if(difference>strength){strength=difference;edge=y;}
  }
  return [{x:(x+.5)/width,y:(Math.max(0,edge-2)+.5)/height,add:false}];
 });
 const groundSamples=groundEdgeSamples([.15,.4,.7,.9]);
 // Check more columns for review feedback only. Keep the four original
 // prompt points so a broader warning cannot crop a continuous candidate.
 const groundWarningSamples=groundEdgeSamples([.08,.11,.19,.24,.30,.35,.45,.50,.56,.62,.66,.75,.81,.86,.94]);
 return {bounds,orientation,queries,groundSamples,groundWarningSamples,foregroundFraction:largest.length/(gw*gh)};
}

