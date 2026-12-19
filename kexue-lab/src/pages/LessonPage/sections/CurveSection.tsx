import { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { CURVES, CURVE_FACTS, type ICurvePoint } from '@/data/lesson';
import { AXIS, CHART_H, CHART_W, smoothPath, toXY } from '@/lib/curve';
import { cn } from '@/lib/utils';

const MODES = [
  {
    id: 'porridge',
    label: '只喝白粥',
    tone: 'text-chart-2',
    note: '白粥的淀粉已经糊化，半小时就被吸收得差不多，能量冲得很急；一小时后又快速往下掉，第三节课前就开始饿。',
    hungry: true,
  },
  {
    id: 'mixed',
    label: '白粥 + 鸡蛋 + 牛奶',
    tone: 'text-primary',
    note: '同样的粥，加上鸡蛋和牛奶。蛋白质消化慢，能量被拖成一条缓坡，四小时后还稳在中段，不用靠零食撑。',
    hungry: false,
  },
] as const;

function CurveSvg({ curve, tone, hungry }: { curve: ICurvePoint[]; tone: string; hungry: boolean }) {
  const [drawn, setDrawn] = useState(false);

  useEffect(() => {
    const id = requestAnimationFrame(() => setDrawn(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const d = smoothPath(curve);
  const end = toXY(curve[curve.length - 1]);
  const markX = AXIS.left + (3 / 4) * (AXIS.right - AXIS.left);

  return (
    <svg
      viewBox={`0 0 ${CHART_W} ${CHART_H}`}
      className="w-full"
      role="img"
      aria-label="上午四小时内身体能量水平变化的示意曲线"
    >
      {[0, 1, 2, 3, 4].map((h) => {
        const x = AXIS.left + (h / 4) * (AXIS.right - AXIS.left);
        return (
          <line
            key={`grid-${h}`}
            x1={x}
            y1={AXIS.top}
            x2={x}
            y2={AXIS.bottom}
            className="stroke-border"
            strokeWidth={1}
            strokeDasharray="3 6"
          />
        );
      })}

      <line x1={AXIS.left} y1={AXIS.bottom} x2={AXIS.right} y2={AXIS.bottom} className="stroke-border" strokeWidth={1.5} />

      {[0, 1, 2, 3, 4].map((h) => {
        const x = AXIS.left + (h / 4) * (AXIS.right - AXIS.left);
        return (
          <text key={`tick-${h}`} x={x} y={CHART_H - 16} textAnchor="middle" className="fill-muted-foreground text-[16px]">
            {h} 小时
          </text>
        );
      })}

      <text x={AXIS.left} y={AXIS.top - 8} className="fill-muted-foreground text-[16px]">
        身体里的能量水平（示意，不是测量值）
      </text>

      {hungry && (
        <>
          <line
            x1={markX}
            y1={AXIS.top + 6}
            x2={markX}
            y2={AXIS.bottom}
            className="stroke-chart-2"
            strokeWidth={1.4}
            strokeDasharray="4 5"
          />
          <text x={markX - 8} y={AXIS.top + 18} textAnchor="end" className="fill-chart-4 text-[15px]">
            第三节课前，这里开始饿
          </text>
        </>
      )}

      <path
        d={d}
        fill="none"
        stroke="currentColor"
        strokeWidth={3.5}
        strokeLinecap="round"
        pathLength={1}
        strokeDasharray={1}
        className={tone}
        style={{ strokeDashoffset: drawn ? 0 : 1, transition: 'stroke-dashoffset 1.8s ease-out' }}
      />
      <circle cx={end.x} cy={end.y} r={5} className={cn('fill-current', tone)} />
    </svg>
  );
}

export default function CurveSection({ onDone }: { onDone: () => void }) {
  const [mode, setMode] = useState<'porridge' | 'mixed'>('porridge');
  const active = MODES.find((item) => item.id === mode) ?? MODES[0];

  return (
    <div>
      <div className="inline-flex rounded-full bg-muted p-1">
        {MODES.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setMode(item.id)}
            aria-pressed={mode === item.id}
            className={cn(
              'rounded-full px-4 py-1.5 text-[15px] transition-colors',
              mode === item.id ? 'bg-card font-medium shadow-sm' : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="mt-5 rounded-2xl border border-border bg-card p-4">
        <CurveSvg key={mode} curve={CURVES[mode]} tone={active.tone} hungry={active.hungry} />
      </div>

      <p className="mt-4 text-[15.5px] leading-7 text-foreground/80">{active.note}</p>

      <ul className="mt-4 grid gap-2 sm:grid-cols-3">
        {CURVE_FACTS.map((fact) => (
          <li key={fact} className="rounded-xl border border-border bg-card px-3.5 py-3 text-[14px] leading-6 text-muted-foreground">
            {fact}
          </li>
        ))}
      </ul>

      <button
        type="button"
        onClick={onDone}
        className="mt-6 inline-flex items-center gap-1.5 rounded-full bg-primary px-5 py-2.5 text-[16px] font-medium text-primary-foreground transition-opacity hover:opacity-90"
      >
        看懂了，去配一顿
        <ArrowRight className="size-4" />
      </button>
    </div>
  );
}
