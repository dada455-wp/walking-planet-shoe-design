import ecco from './reviewed-shoe-regions-v4142.json' with {type:'json'};
import salomon from './reviewed-shoe-regions-v4152.json' with {type:'json'};
import {parseManualPartMap,type ManualPartMap} from './manual-shoe-parts.ts';

/** Reuse only the exact boundary-reviewed photograph; never scale or transfer its masks to another shoe. */
export function getReviewedShoeRegions(sourceHash:string,width:number,height:number):ManualPartMap|undefined{
 const recipe = [ecco, salomon].find(item => item.sourceHash === sourceHash && item.width === width && item.height === height);
 if (!recipe) return;
 const value=JSON.parse(JSON.stringify({version:2,flow:'drawn-regions-v4127',sourceHash:recipe.sourceHash,width:recipe.width,height:recipe.height,viewId:'left_outer',parts:recipe.parts}));
 return parseManualPartMap(value);
}
