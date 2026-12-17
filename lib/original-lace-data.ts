/** Original photographed connections, not measurements of a target shoe. */
export const ORIGINAL_LACE_METHOD_VERSION='original-d-v4139' as const;
export const ORIGINAL_LACE_SOURCES={
 N073:{sha256:'6859c0efbeaf1a1650b1b4f0b3bb467351196771a20fe135480de828254743dd',url:'/lace-references/original-d-n073.png'},
 N005:{sha256:'7dc4563d1787e51f26cc7ffbb017824e462d570daa8c79ccf4026a50c44b5eba',url:'/lace-references/original-d-n005.png'},
} as const;
export type OriginalLaceMethod={version:typeof ORIGINAL_LACE_METHOD_VERSION;sourceId:keyof typeof ORIGINAL_LACE_SOURCES;sha256:string;targetOriginalHash:string;layout:'conditional-support-groups'|'confirmed-anchors';evidence:'not-measured'|'user-confirmed';holeEdge:'cord-hole'|'explicit-metal-eyelet';supportMaterial?:'leather'|'synthetic'};
export function isOriginalLaceMethod(v:unknown):v is OriginalLaceMethod{
 if(!v||typeof v!=='object')return false;
 const p=v as OriginalLaceMethod;
 return p.version===ORIGINAL_LACE_METHOD_VERSION&&p.sourceId in ORIGINAL_LACE_SOURCES&&p.sha256===ORIGINAL_LACE_SOURCES[p.sourceId].sha256&&/^[a-f0-9]{64}$/.test(p.targetOriginalHash)&&['conditional-support-groups','confirmed-anchors'].includes(p.layout)&&p.evidence===(p.layout==='conditional-support-groups'?'not-measured':'user-confirmed')&&['cord-hole','explicit-metal-eyelet'].includes(p.holeEdge)&&(p.supportMaterial===undefined||['leather','synthetic'].includes(p.supportMaterial))&&Object.keys(p).every(k=>['version','sourceId','sha256','targetOriginalHash','layout','evidence','holeEdge','supportMaterial'].includes(k));
}
