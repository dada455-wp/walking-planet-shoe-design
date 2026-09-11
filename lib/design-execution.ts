import type { DesignDna } from './library-dna';
import type { DesignDiversityFamily, DesignDiversityKind } from './design-diversity';

export type DesignExecutionProfile = {
  parentDna: string;
  kind: DesignDiversityKind;
  graphicCount: 0 | 1;
  coverage: string;
  edgeLanguage: string;
  logoRole: string;
  mustShow: string;
  mustAvoid: string;
};

const profiles: Readonly<Record<string, Omit<DesignExecutionProfile, 'kind' | 'graphicCount'>>> = {
  'CLEAN TONAL｜净色同调': { parentDna: 'CLEAN TONAL｜净色同调', coverage: '一至两块完整适配裁片，保留大面积原鞋留白', edgeLanguage: '精确硬边或同色阶软过渡，二者择一', logoRole: '同调或单一对比色，完整保留识别', mustShow: '清楚的同色阶主辅关系', mustAvoid: '零散装饰与无意义小图' },
  'SIGNAL COLOR BREAK｜信号撞色': { parentDna: 'SIGNAL COLOR BREAK｜信号撞色', coverage: '中性色大底约 60–80%，信号色约 10–30%', edgeLanguage: '一处明确硬边切入', logoRole: '可承接信号色或保持高对比', mustShow: '一个远距离可见的撞色焦点', mustAvoid: '多种强调色平均分散' },
  'PASTEL PANEL SPLIT｜粉彩分片': { parentDna: 'PASTEL PANEL SPLIT｜粉彩分片', coverage: '两至三块完整适配裁片，原鞋留白负责缓冲', edgeLanguage: '服从原裁片边界', logoRole: '深色稳定或使用其中一种辅色', mustShow: '轻盈但有主次的粉彩分区', mustAvoid: '彩虹铺满和甜腻贴花' },
  'TONAL LUXURY｜低调奢华': { parentDna: 'TONAL LUXURY｜低调奢华', coverage: '一至两个近色面，强调色不超过约 10%', edgeLanguage: '干净边界与细微明暗差', logoRole: '低对比同色、压暗或小面积金属原色', mustShow: '综合色深度与材质层级', mustAvoid: '高密度纹样和强行炫技' },
  'HERITAGE PATINA｜复古包浆': { parentDna: 'HERITAGE PATINA｜复古包浆', coverage: '只在一块适配闭合表面形成受控旧化', edgeLanguage: '方向性擦染、褪色或干刷三选一', logoRole: '保持清楚识别并避开重度旧化', mustShow: '时间感集中而其余区域干净', mustAvoid: '均匀撒脏、伪造破损与多效果叠加' },
  'METALLIC SURFACE｜金属表面': { parentDna: 'METALLIC SURFACE｜金属表面', coverage: '一块完整适配裁片承担金属视觉', edgeLanguage: '完整裁片硬边，内部只表现哑亮变化', logoRole: '金属 Logo 保持原样，非金属 Logo 可用反差突出', mustShow: '单一金属漆观感与原材质纹理', mustAvoid: '新增金属零件或整鞋镜面化' },
  'STRUCTURAL PATH｜结构路径': { parentDna: 'STRUCTURAL PATH｜结构路径', coverage: '一条主路径跨越两至三个允许区域', edgeLanguage: '沿接缝或受力方向的连续硬边路径', logoRole: '主路径可经过 Logo 周边但不得改变 Logo 形状', mustShow: '明确起点、方向、停顿和收束', mustAvoid: '第二套线网、随机节点和插画' },
  'SPECTRUM FLOW｜光谱流场': { parentDna: 'SPECTRUM FLOW｜光谱流场', coverage: '一条渐变或幻彩流带，其余区域大面积安静', edgeLanguage: '随曲率变化的单一柔边流场', logoRole: '使用流场中的一个颜色，保持轮廓完整', mustShow: '一条连续且有方向的色彩流动', mustAvoid: '平均彩虹铺满和多条无关光带' },
  'FULL CANVAS GRAPHIC｜完整画布图形': { parentDna: 'FULL CANVAS GRAPHIC｜完整画布图形', coverage: '一块宽阔闭合外侧裁片承载一个完整原创图形', edgeLanguage: '图形在真实裁片边界内完成并跨缝分段对位', logoRole: '保留识别，可用同色或描边形成一次呼应', mustShow: '一个完整主图形和最多一处低密度呼应', mustAvoid: '第二套图形、满鞋贴花、随机文字和复制现成作品' },
};

export const designExecutionParentNames = Object.keys(profiles);

const canonicalParentByReference: Readonly<Record<string, string>> = {
  'FOSSIL PLUM': 'HERITAGE PATINA｜复古包浆', 'BROWN DEPTH': 'HERITAGE PATINA｜复古包浆', 'GOTHIC TONAL': 'HERITAGE PATINA｜复古包浆',
  'ALLOY FLASH': 'METALLIC SURFACE｜金属表面', 'ALLOY ACID': 'METALLIC SURFACE｜金属表面', 'MOSS METAL': 'METALLIC SURFACE｜金属表面', 'CARBON BURGUNDY': 'METALLIC SURFACE｜金属表面', 'MONO MATERIAL CONTRAST': 'METALLIC SURFACE｜金属表面',
  'GREY VIOLET HAZE': 'PASTEL PANEL SPLIT｜粉彩分片', 'HAZY MEMORY': 'PASTEL PANEL SPLIT｜粉彩分片',
  'MUSIC CITY GRAPHIC': 'FULL CANVAS GRAPHIC｜完整画布图形', 'ONE SYMBOL ONLY': 'FULL CANVAS GRAPHIC｜完整画布图形',
  'RETRO AQUA PURPLE': 'SPECTRUM FLOW｜光谱流场', 'NARRATIVE GRADIENT': 'SPECTRUM FLOW｜光谱流场', 'TERRAIN FLOW': 'SPECTRUM FLOW｜光谱流场',
  'SOFT HARD COLLISION': 'STRUCTURAL PATH｜结构路径', 'TOE ECHO': 'STRUCTURAL PATH｜结构路径', 'NEUTRAL BUFFER': 'STRUCTURAL PATH｜结构路径',
  'TONAL LOGO': 'CLEAN TONAL｜净色同调', 'INK PEAT ORANGE': 'TONAL LUXURY｜低调奢华',
};

export function inferDesignExecutionProfile(dna: DesignDna, family?: DesignDiversityFamily, referenceName = ''): DesignExecutionProfile {
  const creativeText = `${dna.expression} ${dna.meaning} ${dna.logoStrategy}`.toLocaleLowerCase();
  const normalizedReference = referenceName.split('｜')[0].trim().toUpperCase();
  let name = family?.name || canonicalParentByReference[normalizedReference];
  if (!name) {
    if (/图案|graphic|symbol|插画/.test(creativeText)) name = 'FULL CANVAS GRAPHIC｜完整画布图形';
    else if (/金属|metal|alloy|银|旧金|铬/.test(creativeText)) name = 'METALLIC SURFACE｜金属表面';
    else if (/做旧|擦染|干刷|patina|distress|褪色/.test(creativeText)) name = 'HERITAGE PATINA｜复古包浆';
    else if (/渐变|虹彩|幻彩|flow|fade|光带/.test(creativeText)) name = 'SPECTRUM FLOW｜光谱流场';
    else if (/路径|结构线|速度线|edge|interrupt|工程|分区/.test(creativeText)) name = 'STRUCTURAL PATH｜结构路径';
    else if (dna.colorTension >= 4) name = 'SIGNAL COLOR BREAK｜信号撞色';
    else if (/粉|紫|蓝|pastel|柔和|轻盈/.test(creativeText)) name = 'PASTEL PANEL SPLIT｜粉彩分片';
    else if (dna.colorTension <= 2.5 || /奢华|克制|高级|tonal/.test(creativeText)) name = 'TONAL LUXURY｜低调奢华';
    else name = 'CLEAN TONAL｜净色同调';
  }
  const base = profiles[name] || profiles['CLEAN TONAL｜净色同调'];
  const kind = family?.kind || (name.includes('GRAPHIC') ? 'graphic' : name.includes('PATINA') || name.includes('METALLIC') ? 'finish' : name.includes('PATH') || name.includes('FLOW') ? 'structure' : 'color');
  return { ...base, kind, graphicCount: kind === 'graphic' ? 1 : 0 };
}

export function designExecutionPrompt(profile: DesignExecutionProfile) {
  const graphicRule = profile.graphicCount === 0
    ? '图形数量=0：禁止花卉、文字、字母、数字、符号、贴纸、喷点、飞溅、涂鸦和手绘插画；不可用这些内容填空。'
    : '图形数量=1：只允许一个原创主图形和最多一处低密度呼应，禁止第二套图形或满版装饰。';
  return `执行母 DNA=${profile.parentDna}；类型=${profile.kind}；覆盖=${profile.coverage}；边缘=${profile.edgeLanguage}；Logo角色=${profile.logoRole}；必须看见=${profile.mustShow}；必须避免=${profile.mustAvoid}；${graphicRule}`;
}
