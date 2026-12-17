/** Display names only. Poetic images and compact phrases, never daily requests,
 * errands, slogans, serial suffixes or image-generation instructions. */
export const poeticEditedTitles=`
未央|停云|微澜|清和|霁月|听澜|见山|知秋|照夜|浮岚|归汀|疏影|静川|望舒|栖迟|含章|澄怀|霁川|清晏|流萤|松间|听岚|云栖|望野|溪亭|烟渚|月白|照水|问津|云阙
云水间|月华沉|风入岚|星垂野|山有信|海未眠|花照影|夜听潮|青山远|烟雨迟|清光渡|落照深|晚风吟|雪初霁|月出岫|听松风|云归处|潮生时|林泉引|渡春光|山海吟|浮光辞|薄暮曲|青岚序|霜华引|星河赋|晚潮生|旧梦长|清影渡|山月白|空山语|照晚晴|烟波阔|春山碧|流霞引|微雨歇|海天阔|玉露清|澄江月|飞花令
云深听雨|月落潮生|山色空濛|霁月清风|半汀烟雨|一川星影|松间照月|烟水微茫|长风映雪|浮光入墨|林深见鹿|落日熔金|碧海生烟|春山如黛|月涌寒江|清霜入野|晚照归山|青岚未央|素影成诗|一枕星河|烟雨入弦|汀兰映雪|半溪明月|疏星渡海|落霞成绮|静水流深|山海无声|风过青蘋|月照清溪|寒汀见白|浮云抱月|一径苔深|远岫凝碧|长夜微明|松风入梦|青野留痕|海上微澜|星河欲曙|清光满袖|霁色入怀
潮声入梦|雾起远汀|晴岚映水|夜雨藏锋|青山不语|霜华照野|落英成阵|月白风清|流光拂晓|春水无声|雪映空庭|山河入梦|花信微澜|烟波寄远|暮色生香|半江月色|浮生若梦|墨染山河|晴川历历|风吟竹影|云起苍梧|素月流天|霞染重山|寒星照水|流萤过隙|清秋入画|雾里听潮|月下疏桐|星野长明|山川未晚
一川烟雨入梦|山色入帘青|清风过远山|月色照归舟|星河映长野|云深不知处|一夜满山雪|风起万重山|落日照长川|半山听暮雨|花落水无声|烟雨过江南|清辉满衣襟|长风入我怀|月明千里外|春山听鸟鸣|一念山海阔|疏星落平川|云水共清音|万籁入清弦
`.trim().split(/[|\s]+/u);

// Each list is one grammatical class. Scene names are naming imagery, not a
// claim that an animal, landscape or decorative layer was drawn on the shoe.
const scenes='远山|青山|空山|春山|秋山|重山|远岫|云岫|寒岫|层峦|青峦|云岭|雪岭|长川|晴川|平川|清川|澄江|寒江|春江|清溪|碧溪|溪亭|溪岸|汀洲|寒汀|沙汀|远汀|烟渚|芳洲|云洲|海天|远海|沧海|碧海|澄湾|青湾|云岸|潮岸|长汀|松间|竹径|花径|苔径|深林|山林|林泉|青野|原野|旷野|长野|星野|空庭|石庭|小庭|云庭|疏桐|竹林|青篁|寒塘|碧塘|江南|故园|南浦|古渡|远渡|云渡|归舟|孤舟|轻舟|帆影|云帆'.split('|');
const arrivals='云归|云起|云过|云浮|云横|雾起|雾锁|雾隐|雾散|烟笼|烟生|烟起|霞映|霞落|霞染|霞照|月照|月映|月落|月出|月临|星落|星沉|星映|星照|风过|风起|风入|风吟|风渡|雨过|雨落|雨歇|雨润|雪映|雪落|雪霁|雪染|霜染|霜落|霜映|霜凝|露凝|露映|露染|日照|日暖|日映|光照|光映|光落|潮生|潮映|潮落|波映|波起'.split('|');
const cadences='入梦|未央|无声|有声|清音|余韵|长吟|轻吟|清吟|低吟|疏影|清影|流光|浮光|凝光|微光|清光|含光|照影|照晚|映雪|映月|映霞|映秋|映春|凝碧|染墨|留白|藏锋|听雨|听潮|听风|听雪|听泉|听松|初晴|初霁|初晓|欲曙|向晚|入暮|入夜|知秋|知春|生岚|生烟|含烟|凝霜|拾影|怀远|寄远|归远|澄怀|澄心|清晏|微明|晴晖|晚照|清辉|余晖'.split('|');
const entries=new Map<string,{name:string;family:string;score:number}>();
const add=(name:string,family:string,score=18)=>{if(/^[\p{Script=Han}]{2,6}$/u.test(name)&&!entries.has(name))entries.set(name,{name,family,score});};
for(const name of poeticEditedTitles)add(name,'poetic-edited',24);
for(const a of arrivals)for(const b of scenes){
 if(/潮|波/u.test(a)&&!/江|川|溪|汀|洲|海|湾|岸|渚|塘|浦|渡|舟|帆/u.test(b))continue;
 if(/月出/u.test(a)&&/庭|塘|舟|帆/u.test(b))continue;
 add(a+b,'poetic-scene');
}
for(const a of scenes)for(const b of cadences){
 if(/听泉|听松/u.test(b)&&/海|汀|舟|帆/u.test(a))continue;
 if(b==='听潮'&&!/江|汀|洲|海|湾|岸|浦|渡|舟|帆/u.test(a))continue;
 add(a+b,'poetic-cadence');
}
export const expandedDesignTitles=[...entries.values()];
