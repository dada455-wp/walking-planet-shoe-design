import assert from 'node:assert/strict';

// Complete clauses are the execution oracle. Factoring a repeated common rule
// must preserve every unique instruction, layer identity, carrier and dependency.
export function assertExecutedLayer(prompt, layer, label = layer.id) {
  const programHeader = `${layer.id}[${layer.role}/${layer.medium}/${layer.formKey || ''}/${layer.craftKey || ''}]载体=${layer.resourceIds.join('+')}；依赖=${layer.dependsOn.join('+')}；`;
  const openHeader = `${layer.id}[${layer.role}/${layer.medium}${layer.craftKey ? '/' + layer.craftKey : ''}]依赖${layer.dependsOn.join('+') || '原图'}：`;
  assert.ok(prompt.includes(programHeader) || prompt.includes(openHeader), `${label}: role, form/craft and dependencies must reach the execution section`);
  const header = prompt.includes(programHeader) ? programHeader : openHeader;
  const remaining = prompt.slice(prompt.indexOf(header) + header.length);
  const nextBoundary = remaining.search(/(?:\n|；)[\w:.-]+\[(?:primary|support|retained-anchor|discovery)\/(?:surface|physical-lace|original)(?:\/[^\]\n]*)?\]|\n(?:各执行层共同约束：|参考关系=)|。任何从属层不得/u);
  const ownExecution = nextBoundary < 0 ? remaining : remaining.slice(0, nextBoundary);
  const commonExecution = prompt.split('\n').find(line => line.startsWith('各执行层共同约束：')) || '';
  for (const resource of layer.resourceIds) assert.ok(prompt.includes(resource), `${label}: missing authorized resource ${resource}`);
  const semanticBoundary='只调节已选层；原落位、主形、色组和材质许可不变。';
  let instruction=layer.instruction;
  if(instruction.includes(semanticBoundary) && commonExecution.includes(semanticBoundary)) {
    assert.equal(prompt.split(semanticBoundary).length-1,1,`${label}: shared semantic boundary must appear exactly once`);
    instruction=instruction.replaceAll(semanticBoundary,'');
  }
  for (const clause of instruction.split('；').map(text => text.trim()).filter(Boolean)) {
    const shared = clause.startsWith('色型只用本稿') && clause.includes('不移到保护区补画') && Boolean(commonExecution);
    if(shared && commonExecution.includes('各层共用颜色合同')) {
      const gate='各层共用颜色合同，区域指定色优先；材质或载体不明处原样，不向保护区补画。';
      assert.ok(commonExecution.includes(gate),`${label}: factored scope, color priority and material gate must survive together`);
      assert.equal(prompt.split(gate).length-1,1,`${label}: shared gate must appear exactly once`);
      const palette=prompt.split('\n').find(line=>line.startsWith('颜色：单一配色合同：')) || '';
      assert.ok(palette,`${label}: palette must have its own complete owner`);
      const colors=clause.match(/^色型只用本稿(.+)，区域明确颜色优先/u)?.[1] || '';
      for(const color of colors.split(/[＋+、]/u).map(value=>value.replace(/^少量/u,'').trim()).filter(Boolean))
        assert.ok(palette.includes(color),`${label}: missing palette color ${color}`);
      continue;
    }
    assert.ok((shared ? commonExecution : ownExecution).includes(clause), `${label}: missing complete instruction clause in its own layer ${clause}`);
    if (prompt.includes('各执行层共同约束：') && clause.startsWith('色型只用本稿') && clause.includes('不移到保护区补画'))
      assert.equal(prompt.split(clause).length - 1, 1, `${label}: shared color/material rule must remain complete exactly once`);
  }
}
