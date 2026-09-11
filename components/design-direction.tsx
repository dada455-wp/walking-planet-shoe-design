'use client';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { directionOptions, directionLabel, type DesignDirection } from '@/lib/design-direction';

const labels = { wearer: '鞋款定位', profession: '职业场景', emotion: '客户情绪', colorLanguage: '配色语言', composition: '色彩构图', graphic: '图形与手绘', logo: '标志处理', risk: '创新程度' };
export function DesignDirectionControls({ value, onChange, disabled }: { value: DesignDirection; onChange: (value: DesignDirection) => void; disabled?: boolean }) {
  return <section aria-label="设计方向" className="sf-direction-panel">
    <h3>设计方向</h3>
    <div className="sf-direction-grid">
      {(Object.keys(labels) as (keyof typeof labels)[]).map(key => <div key={key}>
        <div id={`direction-${key}-label`} className="sf-direction-label">{labels[key]}</div>
        <Select value={value[key]} disabled={disabled} onValueChange={next => { if (next && (directionOptions[key] as readonly string[]).includes(next)) onChange({ ...value, [key]: next }); }}>
          <SelectTrigger aria-labelledby={`direction-${key}-label`} className="sf-direction-trigger"><SelectValue>{directionLabel(value[key])}</SelectValue></SelectTrigger>
          <SelectContent className="sf-direction-menu" align="start" sideOffset={6} alignItemWithTrigger={false}>{directionOptions[key].map(option => <SelectItem key={option} value={option}>{directionLabel(option)}</SelectItem>)}</SelectContent>
        </Select>
      </div>)}
      <div><div id="direction-trend-label" className="sf-direction-label">趋势偏好</div>
        <Select value={String(value.trendWeight)} disabled={disabled} onValueChange={next => { if (next != null && ['0', '0.5', '1'].includes(next)) onChange({ ...value, trendWeight: Number(next) }); }}>
          <SelectTrigger aria-labelledby="direction-trend-label" className="sf-direction-trigger"><SelectValue>{value.trendWeight === 0 ? '不偏向热度' : value.trendWeight === 1 ? '更重视趋势' : '均衡'}</SelectValue></SelectTrigger>
          <SelectContent className="sf-direction-menu" align="start" sideOffset={6} alignItemWithTrigger={false}><SelectItem value="0">不偏向热度</SelectItem><SelectItem value="0.5">均衡</SelectItem><SelectItem value="1">更重视趋势</SelectItem></SelectContent>
        </Select>
      </div>
    </div>
    <p>先分析材质和可修改区域，再确定工艺、风格意义、消费者个性、主设计部位、配色、符号与名称。鞋款定位不改变原鞋楦，也不套用性别刻板模板；改变方向只影响新批次。</p>
  </section>;
}
