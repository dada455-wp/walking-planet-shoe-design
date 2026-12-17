import test from 'node:test';
import assert from 'node:assert/strict';
import {encodePartMask, maskAt, partMaskIoU} from '../lib/part-mask.ts';
import {buildMacroShoeGuide} from '../lib/shoe-macro-guide.ts';
import {ShoePartModel} from '../lib/shoe-part-model.ts';

const width = 240;
const height = 144;
const bottom = .83;

function platformShoe({shadow = false} = {}) {
  const rgba = new Uint8Array(width * height * 4).fill(255);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const u = (x + .5) / width;
      const v = (y + .5) / height;
      if (u < .08 || u > .92) continue;
      const top = u < .55 ? .44 - .45 * (u - .08) : .23;
      const i = (y * width + x) * 4;
      if (v >= top && v < bottom) {
        rgba.set(v < .64 ? [115, 70, 43] : [185, 158, 119], i);
      } else if (shadow && v >= bottom && v < .94) {
        const gray = Math.round(219 + 36 * (v - bottom) / (.94 - bottom));
        rgba.set([gray, gray, gray], i);
      }
    }
  }
  const guide = buildMacroShoeGuide(rgba, width, height);
  assert.ok(guide);
  const model = new ShoePartModel();
  model.image = {width, height, rgba: () => ({data: rgba})};
  return {model, guide};
}

function makeMask(contains) {
  const pixels = Uint8Array.from({length: width * height}, (_, i) => {
    return contains((i % width + .5) / width, (Math.floor(i / width) + .5) / height) ? 1 : 0;
  });
  return encodePartMask(pixels, width, height);
}

function mainUpper(guide) {
  const query = guide.queries.find(query => query.id === 'main-upper');
  assert.ok(query);
  return query;
}

function samePoint(a, b) {
  return a.x === b.x && a.y === b.y;
}

test('automatic extraction preserves both ends of a continuous upper outside its initial search window', async () => {
  const {model, guide} = platformShoe();
  const query = mainUpper(guide);
  const upper = makeMask((x, y) => x >= .11 && x <= .90 && y >= .44 - .35 * (x - .08) && y <= .64);
  const calls = [];
  model.infer = async queries => queries.map(({coords, labels}) => {
    calls.push({coords, labels});
    const seed = query.points[0];
    const asksForUpper = coords.some(([x, y], i) => labels[i] === 1 && samePoint({x, y}, seed));
    return asksForUpper ? [{mask: upper, score: .94}] : [];
  });

  assert.deepEqual(await model.predict(query.points, query.box, {addBoxCenter: false}), [],
    'the same whole component falls outside a deliberately local manual box');
  calls.length = 0;
  const regions = await model.automatic();
  const region = regions.find(region => region.surfaceHint === 'midfoot');
  assert.ok(region);
  assert.equal(partMaskIoU(region.mask, upper), 1);
  assert.ok(maskAt(region.mask, .16, .52) && maskAt(region.mask, .86, .52));
  assert.ok(calls.length > guide.queries.length, 'the initial window was followed by an expanded search');
  assert.equal(region.boundaryWarning, undefined);
  assert.ok(!('material' in region) && !('selected' in region) && !('confirmed' in region));
});

test('a missed continuous upper is retried even if a neighboring candidate covers one seed', async () => {
  const {model, guide} = platformShoe();
  const query = mainUpper(guide);
  const front = guide.queries.find(query => query.id === 'front-upper');
  assert.ok(front);
  const center = query.points[Math.floor(query.points.length / 2)];
  const frontCenter = front.points[Math.floor(front.points.length / 2)];
  const upper = makeMask((x, y) => x >= .11 && x <= .90 && y >= .44 - .35 * (x - .08) && y <= .64);
  const frontPatch = makeMask((x, y) => x >= .11 && x <= .51 && y >= .46 && y <= .64);
  const coveredMainSeeds = query.points.filter(point => maskAt(frontPatch, point.x, point.y));
  assert.ok(coveredMainSeeds.length > 0 && coveredMainSeeds.length < query.points.length);
  const alternate = query.points.find(point => point !== center && !maskAt(frontPatch, point.x, point.y));
  assert.ok(alternate);
  const retries = [];
  model.predict = async points => {
    const positive = points.filter(point => point.add);
    if (positive.length === 1 && samePoint(frontCenter, positive[0])) {
      return [{mask: frontPatch, score: .93}];
    }
    if (positive.length !== 1 || !guide.groundSamples.every(seed => points.some(point => !point.add && samePoint(seed, point)))) return [];
    retries.push(positive[0]);
    return samePoint(positive[0], alternate) ? [{mask: upper, score: .94}] : [];
  };

  const regions = await model.automatic();
  assert.ok(retries.length >= 1 && retries.length <= 3);
  assert.ok(retries.some(point => samePoint(point, alternate)));
  assert.ok(regions.some(region => partMaskIoU(region.mask, frontPatch) === 1));
  assert.ok(regions.some(region => region.surfaceHint === 'midfoot' && partMaskIoU(region.mask, upper) === 1));
});

test('cancelling during a missed upper retry stops the remaining searches', async () => {
  const {model} = platformShoe();
  let retries = 0;
  model.predict = async points => {
    if (points.filter(point => point.add).length === 1 && points.some(point => !point.add)) retries++;
    return [];
  };
  await assert.rejects(model.automatic(() => {}, () => retries > 0), /已取消结构提取/);
  assert.equal(retries, 1);
});

test('a bottom candidate reaching the outsole edge stays flagged for boundary review', async () => {
  const {model, guide} = platformShoe({shadow: true});
  const sidewall = guide.queries.find(query => query.id === 'rear-sidewall');
  assert.ok(sidewall);
  const seed = sidewall.points[Math.floor(sidewall.points.length / 2)];
  const mixed = makeMask((x, y) => x >= .08 && x <= .92 && y >= .64 && y < bottom);
  model.predict = async points => {
    const asksForSidewall = points.some(point => point.add && samePoint(seed, point));
    return asksForSidewall ? [{mask: mixed, score: .96}] : [];
  };

  const regions = await model.automatic();
  const region = regions.find(region => region.surfaceHint === 'sidewall');
  assert.ok(region);
  assert.match(region.boundaryWarning, /(?:拆分|修边)/);
  assert.equal(region.alternative, true);
  assert.ok(!('material' in region) && !('selected' in region) && !('confirmed' in region));
});

test('outsole edge samples stay inside the shoe rather than at the end of its soft shadow', () => {
  const {guide} = platformShoe({shadow: true});
  assert.ok(guide.bounds.y1 > bottom + .03, 'the coarse silhouette includes some shadow in this fixture');
  assert.equal(guide.groundSamples.length, 4);
  for (const sample of guide.groundSamples) {
    assert.ok(sample.y < bottom && sample.y > bottom - .035);
    assert.equal(sample.add, false);
  }
  assert.ok(guide.groundWarningSamples.length>guide.groundSamples.length);
  assert.ok(guide.groundWarningSamples.every(sample=>sample.y<bottom&&sample.y>bottom-.035&&!sample.add));
});

test('an additional two bottom columns trigger review without cutting any candidate pixels', async () => {
  const {model,guide}=platformShoe({shadow:true});
  const sidewall=guide.queries.find(query=>query.id==='rear-sidewall');
  const seed=sidewall.points[Math.floor(sidewall.points.length/2)];
  const crossed=guide.groundWarningSamples.filter(p=>p.x>.7&&p.x<.82);
  assert.ok(crossed.length>=2);
  const mixed=makeMask((x,y)=>x>.69&&x<.89&&y>.62&&y<bottom
    &&guide.groundSamples.every(p=>Math.abs(x-p.x)>.009||Math.abs(y-p.y)>.012));
  assert.ok(guide.groundSamples.every(p=>!maskAt(mixed,p.x,p.y)));
  assert.ok(crossed.filter(p=>maskAt(mixed,p.x,p.y)).length>=2);
  model.predict=async points=>points.some(point=>point.add&&samePoint(point,seed))?[{mask:mixed,score:.96}]:[];
  const region=(await model.automatic()).find(part=>part.hint===sidewall.hint);
  assert.equal(region.alternative,true);
  assert.match(region.boundaryWarning,/接地底齿/);
  assert.equal(partMaskIoU(region.mask,mixed),1);
});

test('broad sidewall excludes only supported upper points from the actual prior mask', async () => {
  const {model,guide}=platformShoe();
  const front=guide.queries.find(query=>query.id==='front-upper');
  const sidewall=guide.queries.find(query=>query.id==='broad-sidewall');
  const frontCenter=front.points[Math.floor(front.points.length/2)];
  const sideCenter=sidewall.points[Math.floor(sidewall.points.length/2)];
  const upper=makeMask((x,y)=>Math.abs(x-frontCenter.x)<.04&&Math.abs(y-frontCenter.y)<.05);
  const wall=makeMask((x,y)=>Math.abs(x-sideCenter.x)<.08&&Math.abs(y-sideCenter.y)<.05);
  assert.ok(front.points.some(point=>!maskAt(upper,point.x,point.y)));
  const sidewallNegatives=[];
  model.predict=async points=>{
    const positive=points.filter(p=>p.add);
    if(positive.length===1&&samePoint(positive[0],frontCenter))return [{mask:upper,score:.94}];
    if(positive.length===1&&samePoint(positive[0],sideCenter)){
      sidewallNegatives.push(points.filter(p=>!p.add));
      return [{mask:wall,score:.95}];
    }
    return [];
  };
  await model.automatic();
  assert.ok(sidewallNegatives.length>0);
  for(const points of sidewallNegatives){
    assert.deepEqual(points,[{...frontCenter,add:false}]);
    assert.ok(points.every(point=>maskAt(upper,point.x,point.y)));
  }
});
