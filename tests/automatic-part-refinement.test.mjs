import {test} from 'node:test';
import assert from 'node:assert/strict';
import {
 chooseIndependentPartOutlines,cropLocalPartMask,partNeedsProtectionReview,
 partRefinementCrop,partRefinementSeeds,placeLocalPartMask,shoeUpperDepth,
} from '../lib/automatic-part-refinement.ts';
import {decodePartMask,encodePartMask,maskAt,maskArea} from '../lib/part-mask.ts';
import {partMaskIntersectionArea} from '../lib/part-region-conflicts.ts';

const w=96,h=80;
function rectangle(x0,y0,x1,y1){
 const pixels=new Uint8Array(w*h);
 for(let y=y0;y<y1;y++)pixels.fill(1,y*w+x0,y*w+x1);
 return encodePartMask(pixels,w,h);
}
function fixture(textured=true){
 const parent=rectangle(8,9,88,70),a=rectangle(17,26,42,55),b=rectangle(52,27,79,59);
 const ap=decodePartMask(a),bp=decodePartMask(b),rgba=new Uint8Array(w*h*4);
 for(let i=0;i<w*h;i++){
  const tone=!textured?100:ap[i]?173:bp[i]?48:105;
  rgba.set([tone,tone,tone,255],i*4);
 }
 const point=(x,y)=>({x:(x+.5)/w,y:(y+.5)/h});
 const big={mask:parent,score:.98};
 const observations=[{point:point(25,41),outlines:[big,{mask:a,score:.94}]},
  {point:point(32,49),outlines:[{mask:a,score:.92}]},
  {point:point(65,42),outlines:[big,{mask:b,score:.94}]},
  {point:point(71,50),outlines:[{mask:b,score:.93}]}];
 return {parent,a,b,rgba,observations};
}

test('automatic refinement keeps two re-found visible boundaries rather than the mixed parent',()=>{
 const {parent,a,b,rgba,observations}=fixture();
 const regions=chooseIndependentPartOutlines(parent,rgba,observations);
 assert.equal(regions.length,2);
 assert.deepEqual(regions.map(r=>maskArea(r.mask)).sort((a,b)=>a-b),[maskArea(a),maskArea(b)].sort((a,b)=>a-b));
 assert.equal(partMaskIntersectionArea(regions[0].mask,regions[1].mask),0);
});

test('same-colored continuous surface and outlines cut off by the crop do not become subregions',()=>{
 const plain=fixture(false);
 assert.deepEqual(chooseIndependentPartOutlines(plain.parent,plain.rgba,plain.observations),[]);
 const cut=rectangle(0,10,22,52);
 const observations=[{point:{x:.11,y:.36},outlines:[{mask:cut,score:1}]}];
 assert.deepEqual(chooseIndependentPartOutlines(plain.parent,plain.rgba,observations),[]);
});

test('model seeds stay inside real pixels, and mapping a cropped region preserves holes and original position',()=>{
 const parent=fixture().parent,mask=decodePartMask(parent);
 mask[35*w+31]=0;
 const perforated=encodePartMask(mask,w,h),crop=partRefinementCrop(perforated),within=cropLocalPartMask(perforated,crop);
 const again=placeLocalPartMask(within,crop,w,h);
 assert.deepEqual(decodePartMask(again),mask);
 const seeds=partRefinementSeeds(perforated,fixture().rgba,true);
 assert.ok(seeds.length>=6);
 assert.ok(seeds.every(p=>maskAt(perforated,p.x,p.y)));
});

test('new candidates close to the opening or outside the shoe require protection review',()=>{
 const fg=decodePartMask(rectangle(12,24,90,69));
 const depth=shoeUpperDepth(fg,w,h);
 assert.equal(partNeedsProtectionReview(rectangle(25,25,44,40),fg,depth),true);
 assert.equal(partNeedsProtectionReview(rectangle(25,35,44,57),fg,depth),false);
 assert.equal(partNeedsProtectionReview(rectangle(4,41,30,50),fg,depth),true);
});
