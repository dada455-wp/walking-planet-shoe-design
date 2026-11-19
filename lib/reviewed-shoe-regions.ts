const ecco = {"version":0,"sourceHash":"","width":0,"height":0,"review":{"date":"","method":"","basis":""},"parts":[]} as unknown as {"version":number;"sourceHash":string;"width":number;"height":number;"review":{"date":string;"method":string;"basis":string};"parts":({"id":string;"name":string;"kind":string;"surface":string;"material":string;"selected":boolean;"confirmed":boolean;"candidate":boolean;"designMode":string;"designGroup":string;"regionLabel":string;"points":any[];"mask":{"width":number;"height":number;"runs":(number)[]}})[]};
const salomon = {"sourceHash":"","width":0,"height":0,"parts":[]} as unknown as {"sourceHash":string;"width":number;"height":number;"parts":({"id":string;"name":string;"kind":string;"surface":string;"material":string;"selected":boolean;"points":any[];"mask":{"width":number;"height":number;"runs":(number)[]};"candidate":boolean;"confirmed":boolean;"regionLabel":string;"designMode":string})[]};
import {parseManualPartMap,type ManualPartMap} from './manual-shoe-parts.ts';

/** Reuse only the exact boundary-reviewed photograph; never scale or transfer its masks to another shoe. */
export function getReviewedShoeRegions(sourceHash:string,width:number,height:number):ManualPartMap|undefined{
 const recipe = [ecco, salomon].find(item => item.sourceHash === sourceHash && item.width === width && item.height === height);
 if (!recipe) return;
 const value=JSON.parse(JSON.stringify({version:2,flow:'drawn-regions-v4127',sourceHash:recipe.sourceHash,width:recipe.width,height:recipe.height,viewId:'left_outer',parts:recipe.parts}));
 return parseManualPartMap(value);
}
