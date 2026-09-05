'use client';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { directionOptions, type DesignDirection } from '@/lib/design-direction';

const labels = { emotion: '客户情绪', colorLanguage: '配色语言', composition: '色彩构图', graphic: '图形与手绘', logo: 'Logo 策略', risk: '创造风险' };
export function DesignDirectionControls({ value, onChange, disabled }: { value: DesignDirection; onChange: (value: DesignDirection) => void; disabled?: boolean }) {
  return <section aria-label="设计方向" style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', background: 'var(--card)' }}>
    <div style={{ fontSize: '16px', fontWeight: 600, marginBottom: 12 }}>设计方向</div>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))', gap: 12 }}>
      {(Object.keys(labels) as (keyof typeof labels)[]).map(key => <div key={key}>
        <div id={`direction-${key}-label`} style={{ fontSize: 14, marginBottom: 6 }}>{labels[key]}</div>
        <Select value={value[key]} disabled={disabled} onValueChange={next => { if (next && (directionOptions[key] as readonly string[]).includes(next)) onChange({ ...value, [key]: next }); }}>
          <SelectTrigger aria-labelledby={`direction-${key}-label`} style={{ width: '100%' }}><SelectValue /></SelectTrigger>
          <SelectContent>{directionOptions[key].map(option => <SelectItem key={option} value={option}>{option}</SelectItem>)}</SelectContent>
        </Select>
      </div>)}
      <div><div id="direction-trend-label" style={{ fontSize: 14, marginBottom: 6 }}>趋势权重</div>
        <Select value={String(value.trendWeight)} disabled={disabled} onValueChange={next => { if (next != null && ['0', '0.5', '1'].includes(next)) onChange({ ...value, trendWeight: Number(next) }); }}>
          <SelectTrigger aria-labelledby="direction-trend-label" style={{ width: '100%' }}><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="0">不偏向热度</SelectItem><SelectItem value="0.5">均衡</SelectItem><SelectItem value="1">更重视趋势</SelectItem></SelectContent>
        </Select>
      </div>
    </div>
    <p style={{ fontSize: 14, marginTop: 12, marginBottom: 0, color: 'var(--muted-foreground)' }}>先满足原鞋保护与喷涂、绘画制作条件，再选配色和构图。所有风险等级共用制作门槛；生成结果均待制作评估及试样。改变方向只影响新批次。</p>
  </section>;
}
