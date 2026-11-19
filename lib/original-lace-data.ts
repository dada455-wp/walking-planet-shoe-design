/** Original photographed connections, not measurements of a target shoe. */
export const ORIGINAL_LACE_METHOD_VERSION='original-d-v4139' as const;
export const ORIGINAL_LACE_SOURCES={
 N073:{sha256:'',url:''},
 N005:{sha256:'',url:''},
} as const;
export type OriginalLaceMethod={version:typeof ORIGINAL_LACE_METHOD_VERSION;sourceId:keyof typeof ORIGINAL_LACE_SOURCES;sha256:string;targetOriginalHash:string;layout:'conditional-support-groups'|'confirmed-anchors';evidence:'not-measured'|'user-confirmed';holeEdge:'cord-hole'|'explicit-metal-eyelet';supportMaterial?:'leather'|'synthetic'};
export function isOriginalLaceMethod(v:unknown):v is OriginalLaceMethod{
 if(!v||typeof v!=='object')return false;
 const p=v as OriginalLaceMethod;
 return Boolean(ORIGINAL_LACE_SOURCES[p.sourceId]?.sha256)&&p.version===ORIGINAL_LACE_METHOD_VERSION&&p.sourceId in ORIGINAL_LACE_SOURCES&&p.sha256===ORIGINAL_LACE_SOURCES[p.sourceId].sha256&&/^[a-f0-9]{64}$/.test(p.targetOriginalHash)&&['conditional-support-groups','confirmed-anchors'].includes(p.layout)&&p.evidence===(p.layout==='conditional-support-groups'?'not-measured':'user-confirmed')&&['cord-hole','explicit-metal-eyelet'].includes(p.holeEdge)&&(p.supportMaterial===undefined||['leather','synthetic'].includes(p.supportMaterial))&&Object.keys(p).every(k=>['version','sourceId','sha256','targetOriginalHash','layout','evidence','holeEdge','supportMaterial'].includes(k));
}
