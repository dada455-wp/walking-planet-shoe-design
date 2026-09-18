import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import ts from 'typescript';
const read = path => fs.readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const code = ts.transpileModule(read('lib/library-dna.ts'), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
const { parseDesignDna, matchesLibraryFilters, designDnaPrompt, sourceCategories } = await import('data:text/javascript;base64,' + Buffer.from(code).toString('base64'));
const entries = JSON.parse(read('lib/design-dna-batch.json'));
const migration = read('drizzle/0004_cross_category_design_dna.sql');
const defaults = { category: 'all', tier: 'all', source: 'all', query: '', status: 'all' };

test('29 canonical records cover requested names, all source categories and valid color proportions', () => {
  assert.equal(entries.length, 29);
  assert.equal(new Set(entries.map(e => e.id)).size, entries.length);
  for (const e of entries) assert.ok(parseDesignDna(e.designDna), e.name);
  for (const c of sourceCategories) assert.ok(entries.some(e => e.designDna.sourceCategories.includes(c)), c);
  for (const name of ['TERRACOTTA HEAT','ALLOY ACID','GREY VIOLET HAZE','FOSSIL PLUM','GOTHIC TONAL','RETRO AQUA PURPLE','CARBON BURGUNDY','ICE SIGNAL','BLACK PINK BREAK','MOSS METAL','MONO MATERIAL CONTRAST','BROWN DEPTH','EARTH DOUBLE ACCENT','HIGH-VIS MONO','MUSIC CITY GRAPHIC','TERRAIN FLOW','SOFT HARD COLLISION','TONAL LOGO','LOGO COLOR PUNCH','ONE SYMBOL ONLY']) assert.equal(entries.filter(e => e.name.startsWith(name + '｜') || e.designDna.aliases.includes(name)).length, 1, name);
});
test('combined filters intersect correctly, aliases and lowercase search resolve to one canonical entry', () => {
  const find = filters => entries.filter(e => matchesLibraryFilters(e, { ...defaults, ...filters }));
  assert.equal(find({query: '  alloy acid  '}).length, 1);
  assert.equal(find({query: 'ALLOY',tier:'daily',source:'运动'}).length, 1);
  assert.equal(find({query: 'ALLOY',tier:'season'}).length, 0);
  assert.ok(find({tier:'classic',source:'音乐'}).some(e => e.name.startsWith('MUSIC CITY')));
  assert.equal(find({status:'archived'}).length, 0);
  for (const tier of ['daily','season','classic']) assert.ok(find({tier}).length);
});
test('legacy records remain visible and can be filtered separately', () => {
  const legacy = {...entries[0], designDna: undefined};
  assert.ok(matchesLibraryFilters(legacy, defaults));
  assert.ok(matchesLibraryFilters(legacy,{...defaults,tier:'unclassified'}));
  assert.equal(matchesLibraryFilters(legacy,{...defaults,tier:'daily'}), false);
});
test('invalid ratios, malformed colors, out-of-range tension and incomplete metadata are rejected', () => {
  const d = entries[0].designDna;
  for (const bad of [{...d,colors:[{...d.colors[0],percent:99}]},{...d,colorTension:6},{...d,aliases:null},{...d,expression:undefined},{...d,colors:[{...d.colors[0],percent:100,hex:'red'}]}]) assert.equal(parseDesignDna(bad),undefined);
});
test('migration preserves existing records, status, images and creation dates; data replay does not reset later edits', () => {
  const db = new DatabaseSync(':memory:');
  for (const name of fs.readdirSync(new URL('../drizzle/',import.meta.url)).filter(n=>n.endsWith('.sql') && n<'0004').sort()) db.exec(read('drizzle/'+name));
  const insert = db.prepare('INSERT INTO design_library_entries (id,name,category,status,image_key,created_at,updated_at) VALUES (?,?,?,?,?,?,?)');
  insert.run('culture-symbol-urban-sound','城市与声音符号语言','culture','archived','keep-image','original-date','original-date');
  insert.run('culture-symbol-natural-living','自然与生命符号语言','culture','active',null,'original-date','original-date');
  insert.run('custom','用户手工资料','theme','draft','custom-image','original-date','original-date');
  db.exec(migration);
  assert.equal(db.prepare('SELECT count(*) AS n FROM design_library_entries').get().n,30);
  const kept = db.prepare("SELECT * FROM design_library_entries WHERE id='culture-symbol-urban-sound'").get();
  assert.equal(kept.status,'archived');assert.equal(kept.image_key,'keep-image');assert.equal(kept.created_at,'original-date');assert.ok(JSON.parse(kept.design_dna).colors);
  assert.equal(db.prepare("SELECT name FROM design_library_entries WHERE id='custom'").get().name,'用户手工资料');
  db.exec("UPDATE design_library_entries SET name='管理员调整', status='archived' WHERE id='dna-alloy-flash'");
  db.exec(migration.slice(migration.indexOf('--> statement-breakpoint')));
  assert.equal(db.prepare('SELECT count(*) AS n FROM design_library_entries').get().n,30);
  assert.equal(db.prepare("SELECT name FROM design_library_entries WHERE id='dna-alloy-flash'").get().name,'管理员调整');
  db.close();
});
test('prompt carries actual colors, proportions, expression and allowed boundaries', () => {
  const d=entries[0].designDna, text=designDnaPrompt(d);
  for (const c of d.colors) assert.ok(text.includes(`${c.name} ${c.percent}%`));
  for (const part of ['Intervention Method → Expression / Composition → Color → Culture / Meaning → Commercial / Transferability','设计介入方法、改变区域、尺度、边缘、Logo角色和远近层级','颜色用于完成方法，不能代替方法','必须尽量直接使用这组色域','一种主工艺和一至两种相容辅助工艺','除明确的精准极简方法外，纯改色','一个远看主视觉',d.expression,d.logoStrategy]) assert.ok(text.includes(part),part);
  for (const part of ['平台中“鞋帮”按设计者实图定义','整条中底外侧宽带／侧墙','按可见厚度、高度和有效面积确定','宽厚、有明显垂直面积时必须重点设计','细薄、低矮、接近窄边时仍可改色','不强制成为重点','不得为了扩大画布把鞋帮画厚','压印或浮雕非金属 Logo 可以改色','覆盖在网面外侧的非金属橡胶、硅胶、TPU、塑件或合成材料','主要可设计实体表面','不能整组保持原色或只做极少点缀','骨架成为主视觉并把同一配色、路径或图形延续到中底侧墙或其他实体裁片','外侧鞋面 Logo／文字','交叉品牌条纹','条纹之间及后方完整可见的中腰承载面','条纹周边皮革包边','不得因打孔、条纹间隔或材料缝隙被刻意留白','跨缝笔触按相邻材料分段对位延续','中央 Logo 承载面','可分别使用不同颜色','皮纹、表面纹路、车线、边缘和层叠','金属 Logo 是唯一不可改色的 Logo','只保护最底部真实接地外底与底纹']) assert.ok(text.includes(part),part);
  for (const part of ['逐块建立完整表面地图','可设计实体、按材质限制表达的表面和保护区','高帮、低帮及鞋帮厚薄只改变视觉主次','主视觉、辅助、连续衔接或有意支撑留白','禁止因漏识别留下与整体无关的原色孤岛','覆盖网面的非金属支撑条、笼状骨架或外置框架按一组完整可设计表面计算','不能套用有意留白','不能在周边已设计时仍全部保持原色','输出前从鞋头到后跟、从鞋面到侧墙检查一次整体完成度']) assert.ok(text.includes(part),part);
});
