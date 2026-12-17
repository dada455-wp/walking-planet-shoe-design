import base from './reference-programs-v421.json' with {type:'json'};
import f from './reference-f-v4166.json' with {type:'json'};

export default {...base, programs:[...base.programs,...f.programs], sourceMapping:[...base.sourceMapping,...f.variants]};
