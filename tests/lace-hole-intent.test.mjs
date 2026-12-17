import test from 'node:test';
import assert from 'node:assert/strict';
import {findLaceHoleLimitConflict} from '../lib/lace-hole-intent.ts';
test('numeric hole ceiling rejects explicit one-side excess without miscounting original holes or both-side totals',()=>{
  for(const text of ['外侧改为六个新增穿透孔','每侧只需4个小环，每环穿2个新孔','单侧新增6孔','每侧新增6个鞋孔，穿完整第二条鞋带','每侧8个金属眼','外侧打六个孔','内侧设置十二个鞋眼','each side add 6 new holes']) assert.ok(findLaceHoleLimitConflict(text),text);
  for(const text of ['原鞋每侧有8个鞋眼，只用原孔','每侧新增5孔','每侧新增三孔','不要新增6孔','单侧原有8个鞋眼保持不变','原有6孔继续用，每侧新增4孔','整双共新增8孔','外层新增6孔，分配到内外两侧']) assert.equal(findLaceHoleLimitConflict(text),undefined,text);
});
