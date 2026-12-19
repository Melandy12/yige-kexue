import { useState } from 'react';
import { ArrowRight, Check, Plus, RotateCcw } from 'lucide-react';
import { toast } from 'sonner';
import { FOODS, TARGET } from '@/data/lesson';
import { store } from '@/lib/store';
import { cn } from '@/lib/utils';

type MetricState = 'low' | 'ok' | 'high';

function stateText(state: MetricState) {
  if (state === 'ok') return '刚好';
  return state === 'low' ? '偏少' : '偏多';
}

function Metric({ label, value, state }: { label: string; value: string; state: MetricState }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-border/70 py-2.5 last:border-b-0">
      <span className="text-[15px] text-muted-foreground">{label}</span>
      <span className="flex items-center gap-2">
        <span className="text-[15.5px] font-medium tabular-nums">{value}</span>
        <span
          className={cn(
            'rounded-full px-2 py-0.5 text-[12.5px] font-medium',
            state === 'ok' ? 'bg-primary/12 text-primary' : 'bg-chart-2/25 text-chart-4',
          )}
        >
          {stateText(state)}
        </span>
      </span>
    </div>
  );
}

export default function PlateSection({ onDone }: { onDone: () => void }) {
  const [picked, setPicked] = useState<string[]>(() => store.get<string[]>('plate', []));

  const pickedFoods = FOODS.filter((food) => picked.includes(food.id));
  const energy = pickedFoods.reduce((sum, food) => sum + food.energy, 0);
  const protein = pickedFoods.reduce((sum, food) => sum + food.protein, 0);
  const vegCount = pickedFoods.filter((food) => food.veg).length;

  const energyState: MetricState = energy < TARGET.energyMin ? 'low' : energy > TARGET.energyMax ? 'high' : 'ok';
  const proteinState: MetricState = protein < TARGET.proteinMin ? 'low' : 'ok';
  const vegState: MetricState = vegCount < TARGET.vegMin ? 'low' : 'ok';

  const notes: string[] = [];
  if (energyState === 'low' && energy > 0) notes.push('能量偏少，这顿早餐撑不到中午。');
  if (energyState === 'high') notes.push('能量偏多，一顿吃出两顿的量，上午容易犯困。');
  if (energyState === 'ok') notes.push('能量落在一餐该有的范围里。');
  if (proteinState === 'low') notes.push('蛋白质不够，能量还是会冲高又落下。');
  if (vegState === 'low') notes.push('蔬果不到两份，膳食纤维偏少。');
  if (picked.length === 0) notes.push('先从左边挑几样放进早餐盘。');

  const toggle = (id: string) => {
    setPicked((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const reset = () => {
    setPicked([]);
    store.set('plate', []);
  };

  const save = () => {
    if (picked.length < 2) {
      toast.error('至少放两样食物，这顿早餐才记得下来');
      return;
    }
    store.set('plate', picked);
    store.set('plateSummary', {
      items: pickedFoods.map((food) => food.name),
      energy,
      protein,
      vegCount,
    });
    toast.success('记到作品墙了');
    onDone();
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
      <div>
        <p className="text-[15px] leading-6 text-muted-foreground">点一下加进早餐盘，再点一下拿出来。看早餐盘里的数字怎么变。</p>
        <ul className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {FOODS.map((food) => {
            const active = picked.includes(food.id);
            return (
              <li key={food.id}>
                <button
                  type="button"
                  onClick={() => toggle(food.id)}
                  className={cn(
                    'flex w-full flex-col items-start gap-1 rounded-xl border px-3 py-3 text-left transition-colors',
                    active
                      ? 'border-primary bg-primary/8'
                      : 'border-border bg-card hover:border-primary/40 hover:bg-accent',
                  )}
                >
                  <span className="flex w-full items-center justify-between gap-2">
                    <span className="text-[15.5px] font-medium">{food.name}</span>
                    {active ? (
                      <Check className="size-4 shrink-0 text-primary" />
                    ) : (
                      <Plus className="size-4 shrink-0 text-muted-foreground" />
                    )}
                  </span>
                  <span className="text-[13px] text-muted-foreground">
                    {food.category} · 约 {food.energy} 千卡
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="rounded-2xl border border-border bg-card p-5">
        <div className="flex items-center justify-between">
          <h3 className="text-[14.5px] font-semibold">我的早餐盘</h3>
          {picked.length > 0 && (
            <button
              type="button"
              onClick={reset}
              className="inline-flex items-center gap-1 text-[13.5px] text-muted-foreground hover:text-foreground"
            >
              <RotateCcw className="size-3.5" />
              重来
            </button>
          )}
        </div>

        {pickedFoods.length === 0 ? (
          <p className="mt-3 rounded-xl border border-dashed border-border px-3.5 py-6 text-center text-[14px] text-muted-foreground">
            盘子是空的
          </p>
        ) : (
          <ul className="mt-3 flex flex-wrap gap-1.5">
            {pickedFoods.map((food) => (
              <li key={food.id} className="rounded-full bg-secondary px-2.5 py-1 text-[13.5px] text-secondary-foreground">
                {food.name}
              </li>
            ))}
          </ul>
        )}

        <div className="mt-4">
          <Metric label="能量" value={`${energy} / ${TARGET.energyMin}—${TARGET.energyMax} 千卡`} state={energyState} />
          <Metric label="蛋白质" value={`${protein} / ${TARGET.proteinMin} 克以上`} state={proteinState} />
          <Metric label="蔬果" value={`${vegCount} / ${TARGET.vegMin} 份`} state={vegState} />
        </div>

        <ul className="mt-4 space-y-1.5">
          {notes.map((note) => (
            <li key={note} className="text-[14px] leading-6 text-foreground/80">
              {note}
            </li>
          ))}
        </ul>

        <button
          type="button"
          onClick={save}
          className="mt-5 inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-primary px-4 py-2.5 text-[15.5px] font-medium text-primary-foreground transition-opacity hover:opacity-90"
        >
          记下这顿早餐
          <ArrowRight className="size-4" />
        </button>
      </div>
    </div>
  );
}
